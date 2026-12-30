// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책 (어드민 사용자 관리 `A3`)
// 📍 이 파일: apps/server/src/admin/users/users.service.ts
// 🔨 상태: 구현(2026-12-26)
// 🔗 협력 및 연결 — users.repository.ts, users.controller.ts, users/users.service.ts(`suspend`·`unsuspend`, A),
//    feeding-sos/feeding-sos.service.ts(`closeActiveByRequester`·`reopenByAcceptor`, D)
// 📚 근거 — 01 §7.2(`A3`), 06 §8.2, 00 §6.5(남의 테이블 쓰기는 주인 함수에 `tx`를 넘겨요)
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일
//   목록·상세: repository가 읽은 값을 화면 모양(DTO)으로 바꿔요(시각은 KST `+09:00`, 탈퇴한 사용자는 개인정보 칸을 null로).
//   정지: 한 트랜잭션에서 아래 세 가지를 같은 `tx`로 불러요. 하나라도 실패하면 모두 되돌려요.
//
//     db.transaction(async (tx) => {
//       ① UsersService.suspend(tx, userId)                       상태를 SUSPENDED로 (없으면 404, 탈퇴면 409)
//       ② SosService.closeActiveByRequester(tx, id, 'ADMIN_ACTION')  그 사람이 요청한 활성 SOS 마감 (수락자에게 알림)
//       ③ SosService.reopenByAcceptor(tx, userId)                그 사람이 수락한 SOS를 다시 열기 (요청자에게 알림)
//     });
//
//   ①을 먼저 하는 이유: 사용자 행을 먼저 잠가서, 같은 사람을 동시에 정지·해제해도 한쪽이 기다린 뒤 이어지게 해요.
//   정지된 본인에게는 알림을 보내지 않아요(01 §7.2). 이미 정지 상태에서 다시 정지해도 오류 없이 끝나요(SOS는 이미 정리돼서 바뀌는 게 없어요).
//   해제는 상태만 `ACTIVE`로 되돌려요. 정지 때 마감·재오픈된 SOS는 되돌리지 않고, 운영자가 따로 숨긴 콘텐츠는 그대로 숨어 있어요(01 §7.2).
import { Injectable, NotFoundException } from '@nestjs/common';
import { PERIOD_DAYS, toKst } from '@gilnyang/shared';
import { PrismaService } from '../../database/prisma.service.js';
import { SosService } from '../../feeding-sos/feeding-sos.service.js';
import { UsersService } from '../../users/users.service.js';
import type {
  AdminUserListItemDto,
  AdminUserRole,
  AdminUserStatus,
  GetAdminUsersQueryDto,
  GetAdminUsersResponseDto,
} from './dto/get-users.dto.js';
import type {
  AdminUserInviteCodesDto,
  AdminUserPromotionDto,
  GetAdminUserResponseDto,
} from './dto/get-users-userid.dto.js';
import { AdminUsersRepository } from './users.repository.js';

type DetailRow = NonNullable<Awaited<ReturnType<AdminUsersRepository['findDetail']>>>;

/** 시각을 KST(`+09:00`) 문자열로 바꿔요. 값이 없으면 null이에요. */
function toKstOrNull(value: Date | null | undefined): string | null {
  return value ? toKst(value).format() : null;
}

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly repository: AdminUsersRepository,
    private readonly usersService: UsersService,
    private readonly sosService: SosService,
    private readonly prisma: PrismaService,
  ) {}

  /** 목록: 필터·검색·페이지에 맞는 사용자와 전체 건수를 화면 모양으로 돌려줘요. */
  async list(query: GetAdminUsersQueryDto): Promise<GetAdminUsersResponseDto> {
    const { items, totalCount } = await this.repository.list({
      role: query.role,
      status: query.status,
      q: query.q || undefined, // 빈 문자열은 "검색 안 함"
      page: query.page ?? 1,
    });

    return {
      totalCount,
      items: items.map((row): AdminUserListItemDto => {
        // 탈퇴한 사용자는 개인정보가 남아 있더라도 내보내지 않음(화면은 `탈퇴한 사용자`, `-`)
        // 따라서 return에 해당 속성은 삼항 연산자로 리턴함
        const isWithdrawn = row.status === 'WITHDRAWN';
        return {
          id: row.id,
          nickname: isWithdrawn ? null : row.nickname,
          provider: isWithdrawn ? null : row.provider,
          role: isWithdrawn ? null : (row.role as AdminUserRole),
          status: row.status as AdminUserStatus,
          createdAt: toKst(row.createdAt).format(),
          catCount: row.cats,
          spotCount: row.feedingSpots,
        };
      }),
    };
  }

  /** 상세: 없는 사용자는 404예요. */
  async detail(userId: number): Promise<GetAdminUserResponseDto> {
    const found = await this.repository.findDetail(userId);
    if (!found) throw new NotFoundException('사용자를 찾을 수 없어요.');

    const { user } = found;
    const isWithdrawn = user.status === 'WITHDRAWN';

    return {
      id: user.id,
      status: user.status as AdminUserStatus,
      nickname: isWithdrawn ? null : user.nickname,
      provider: isWithdrawn ? null : user.provider,
      role: isWithdrawn ? null : (user.role as AdminUserRole),
      createdAt: toKst(user.createdAt).format(),
      promotion: isWithdrawn ? null : this.#toPromotion(found),
      neighborhoods: found.neighborhoods.map((n) => n.regionName),
      catCount: found.catCount,
      spotCount: found.spotCount,
      inviteCodes:
        !isWithdrawn && user.role === 'GUARDIAN_BUTLER' ? this.#toInviteCodes(found) : null,
      suspendedAt: toKstOrNull(user.suspendedAt),
      withdrawnAt: toKstOrNull(user.withdrawnAt),
      // 재가입 차단 기록은 소셜 계정을 해시로만 저장해서 사용자와 연결할 수 없어요. 그래서 탈퇴일 + 14일로 계산해요.
      rejoinAvailableAt: user.withdrawnAt
        ? toKst(user.withdrawnAt).add(PERIOD_DAYS.rejoinBlockAfterWithdrawal, 'day').format()
        : null,
    };
  }

  /** 정지: 한 트랜잭션으로 상태 변경 + 요청 SOS 마감 + 수락 SOS 재오픈(파일 위쪽 그림 참고). */
  async suspend(userId: number): Promise<void> {
    await this.prisma.db.transaction(async (tx) => {
      await this.usersService.suspend(tx, userId); //일반 사용자서비스에서 사용하는 suspend
      await this.sosService.closeActiveByRequester(tx, userId, 'ADMIN_ACTION');
      await this.sosService.reopenByAcceptor(tx, userId);
    });
  }

  /** 정지 해제: 상태만 되돌려요. SOS와 운영자 숨김은 건드리지 않아요. */
  async unsuspend(userId: number): Promise<void> {
    await this.prisma.db.transaction(async (tx) => {
      await this.usersService.unsuspend(tx, userId);
    });
  }

  /** 승급 행: 수호집사는 승급일·방식, 집사는 가장 최근 신청의 상태예요(정책 01 §7.2). */
  #toPromotion(found: DetailRow): AdminUserPromotionDto {
    const { user, application } = found;

    if (user.role === 'GUARDIAN_BUTLER') {
      return {
        kind: 'PROMOTED',
        date: toKstOrNull(user.promotedAt),
        type: user.promotionType,
        applicationId: null,
      };
    }
    if (application?.status === 'PENDING') {
      return {
        kind: 'PENDING',
        date: toKst(application.createdAt).format(),
        type: null,
        applicationId: application.id,
      };
    }
    if (application?.status === 'REJECTED') {
      return {
        kind: 'REJECTED',
        date: toKst(application.reviewedAt ?? application.createdAt).format(),
        type: null,
        applicationId: null,
      };
    }
    return { kind: 'NONE', date: null, type: null, applicationId: null };
  }

  /** 수호집사가 발급한 초대 코드 목록(코드를 쓴 사람은 알려 주지 않아요). */
  #toInviteCodes(found: DetailRow): AdminUserInviteCodesDto {
    return {
      issuedCount: found.user.inviteCodeIssuedCount,
      codes: found.inviteCodes.map((code) => ({
        code: code.code,
        status: code.status,
        issuedAt: toKst(code.createdAt).format(),
        usedAt: toKstOrNull(code.usedAt),
      })),
    };
  }
}
