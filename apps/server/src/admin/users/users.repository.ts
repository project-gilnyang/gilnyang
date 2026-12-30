// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근 (어드민 사용자 관리 `A3`)
// 📍 이 파일: apps/server/src/admin/users/users.repository.ts
// 🔨 상태: 구현(2026-12-26)
// 🔗 협력 및 연결 — users.service.ts, database/prisma.service.ts
// 📚 근거 — 01 §7.2(`A3`), 00 §6.5(다른 담당 테이블은 읽기만), ERD users · cats · feeding_spots · guardian_applications · user_neighborhoods · invite_codes
// ══════════════════════════════════════════════════════════════
//
// 이 파일이 하는 일: 목록·상세에 필요한 값을 DB에서 읽어 와요. 쓰기는 하지 않아요(정지·해제는 `UsersService`가 해요).
//   - 다른 담당의 테이블(고양이·밥자리·승급 신청·활동 동네·초대 코드)은 그 담당의 서비스를 부르지 않고 읽기만 해요(00 §6.5).
//   - 개수는 "삭제한 것(deleted_at)은 빼고, 운영자 숨김·정지로 숨김은 포함"으로 세요(2026-12-26 사용자 결정, 정책 미개정).
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AdminUserRole, AdminUserStatus } from './dto/get-users.dto.js';

/** 한 페이지 건수(어드민 공통 규칙, 01 §7). */
export const ADMIN_USERS_PAGE_SIZE = 20;

export interface ListUsersFilter {
  role?: AdminUserRole;
  status?: AdminUserStatus;
  /** 닉네임 검색어(앞뒤 공백을 지운 값). 비어 있으면 검색하지 않아요. */
  q?: string;
  page: number;
}

/**
 * 검색 기능에서 특수문자로 명령이 될 경우를 방지하기 위함 함수
 * LIKE 검색에서 특별한 뜻을 가진 글자(`%` `_` `\`)를 그냥 글자로 취급하게 앞에 `\`를 붙여요.
 * 안 하면 검색어 `%`가 모든 닉네임에 맞아 버려요. PostgreSQL의 LIKE·ILIKE는 `\`가 기본 이스케이프 글자예요.
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class AdminUsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 목록 한 페이지와 전체 건수를 같은 시점의 데이터로 읽어요
   * (건수와 목록 사이에 가입·탈퇴가 끼어도 어긋나지 않게). */
  list(filter: ListUsersFilter) {
    return this.prisma.db.transaction(
      async (tx) => {
        let users = tx.orm.public.User;

        if (filter.status) users = users.where({ status: filter.status });
        // 탈퇴한 사용자는 `role` 값이 남아 있어도 화면에서 `-`로 보여 주므로, 역할 필터(집사·수호집사)에서는 상태로 걸러내요.
        if (filter.role) {
          users = users.where({ role: filter.role }).where((u) => u.status.neq('WITHDRAWN'));
        }
        // 탈퇴한 사용자는 닉네임 검색에서 빼요(01 §7.2). 닉네임이 지워지지 않은 경우가 있어도 정책이 지켜지게 조건으로도 막아요.
        if (filter.q) {
          const pattern = `%${escapeLikePattern(filter.q)}%`;
          users = users
            .where((u) => u.status.neq('WITHDRAWN'))
            .where((u) => u.nickname.ilike(pattern));
        }

        const { totalCount } = await users.aggregate((a) => ({ totalCount: a.count() }));

        //페이지네이션 구현
        const offset = (filter.page - 1) * ADMIN_USERS_PAGE_SIZE;
        if (offset >= totalCount) return { items: [], totalCount }; //쿼리에 page 값이 유효하지 않을 때 방지

        const items = await users
          .select('id', 'nickname', 'provider', 'role', 'status', 'createdAt')
          // 냥이 카드·밥자리 수: 한 줄씩 세는 대신 DB가 사용자별로 한 번에 세어 줘요.
          .include('cats', (cats) => cats.where((c) => c.deletedAt.isNull()).count())
          .include('feedingSpots', (spots) => spots.where((s) => s.deletedAt.isNull()).count())
          .orderBy((u) => u.id.desc()) // 최근 가입순(Figma 목록 안내: 최근 가입한 사용자가 위에)
          .offset(offset)
          .limit(ADMIN_USERS_PAGE_SIZE)
          .all();
        return { items, totalCount };
      },
      //트랜잭션의 두번째 옵션: 격리 수준을 정할 수 있다
      //RepeatableRead: 트랜잭션이 시작하는 시점의 DB 상태를 두번 읽어서 끝날때까지 동일한 DB 상태를 보고
      //작업을 진행하고 조회할 수 있다. 즉 트랜잭션 작업 중간에 DB가 새로 변경되어도 끝났을 때 조회 목록이
      //어긋나는 것을 막을 수 있다.
      { isolationLevel: 'RepeatableRead' },
    );
  }

  /**
   * 상세 한 건에 필요한 값을 모두 읽어요. 사용자가 없으면 null이에요.
   * 탈퇴한 사용자는 읽기 전용 화면이라 승급·활동 동네·초대 코드는 읽지 않아요(개수만 남아요).
   */
  findDetail(userId: number) {
    return this.prisma.db.transaction(
      async (tx) => {
        const user = await tx.orm.public.User.where({ id: userId })
          .select(
            'id',
            'status',
            'nickname',
            'provider',
            'role',
            'createdAt',
            'promotedAt',
            'promotionType',
            'inviteCodeIssuedCount',
            'suspendedAt',
            'withdrawnAt',
          )
          .first();
        if (!user) return null;

        const { catCount } = await tx.orm.public.Cat.where({ authorId: userId })
          .where((c) => c.deletedAt.isNull())
          .aggregate((a) => ({ catCount: a.count() }));
        const { spotCount } = await tx.orm.public.FeedingSpot.where({ authorId: userId })
          .where((s) => s.deletedAt.isNull())
          .aggregate((a) => ({ spotCount: a.count() }));

        if (user.status === 'WITHDRAWN') {
          return {
            user,
            catCount,
            spotCount,
            application: null,
            neighborhoods: [],
            inviteCodes: [],
          };
        }

        // 가장 최근 신청 1건(집사의 승급 행: 신청 없음 · 심사 중 · 반려)
        const application = await tx.orm.public.GuardianApplication.where({ userId })
          .orderBy((a) => a.createdAt.desc())
          .select('id', 'status', 'createdAt', 'reviewedAt')
          .first();
        const neighborhoods = await tx.orm.public.UserNeighborhood.where({ userId })
          .orderBy((n) => n.slot.asc())
          .select('regionName')
          .all();
        const inviteCodes =
          user.role === 'GUARDIAN_BUTLER'
            ? await tx.orm.public.InviteCode.where({ issuerUserId: userId })
                .orderBy((c) => c.id.asc())
                .select('code', 'status', 'createdAt', 'usedAt')
                .all()
            : [];

        return { user, catCount, spotCount, application, neighborhoods, inviteCodes };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
