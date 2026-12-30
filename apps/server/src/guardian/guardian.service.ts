// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/guardian/guardian.service.ts
// 🔨 상태: reject·approve 구현(2026-12-17) · 알림(afterCommit+notify) 연결(2026-12-20) · 409 오류 문구(message) 추가(2026-12-21) · approve에 A promote 연결(2026-12-21, 실패하면 409 APPLICATION_STATE_CHANGED) · approve에 C setInitial 연결 · 승급 API 4개(코드 확인 · 코드 승급 · 승급 B 신청 · 내 심사 중 신청) 구현 · 동네 값을 C verifyRegion으로 확인(2026-12-23) · 탈퇴 정리 removeAllByUser 구현(2026-12-24, 증빙 사진 파일은 커밋 후 S3 삭제) · reject는 신청자가 이미 수호집사면 알림 없음(2026-12-28). · 탈퇴 때 증빙 폴더(private/evidence/{userId}/)를 접두사로 함께 정리(2026-12-30).
// 🔗 협력 및 연결 — guardian.controller.ts, guardian.module.ts, guardian.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 승급 A는 E consume → A promote → C setInitial; 승급 B 승인/반려 처리 주인은 D.
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S | 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// GET /api/v1/guardian/applications/me | 가드 M, A | 내 심사 중 신청
// POST /api/v1/guardian/applications | 가드 M, A, S | 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴

import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import { GuardianRepository } from './guardian.repository.js';
import { ERROR_CODE, ERROR_DEFINITIONS, normalizeInviteCode, toKst } from '@gilnyang/shared';
import { NotificationService } from '../notifications/notifications.service.js';
import { afterCommit } from '../common/transaction/after-commit.js';
import { UsersService } from '../users/users.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { InviteCodeService } from '../invite-codes/invite-codes.service.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import {
  NeighborhoodSearchService,
  type VerifiedRegion,
} from '../neighborhoods/neighborhood-search.service.js';
import type { NeighborhoodInputDto } from './dto/neighborhood-input.dto.js';
import type { PostGuardianPromoteByCodeDto } from './dto/post-guardian-promote-by-code.dto.js';
import type { PostGuardianApplicationsDto } from './dto/post-guardian-applications.dto.js';
import type { PostGuardianInviteCodesCheckResponseDto } from './dto/post-guardian-invite-codes-check.dto.js';
import type {
  GetGuardianApplicationsMeResponseDto,
  GuardianApplicationDto,
} from './dto/get-guardian-applications-me.dto.js';

/** 운영자가 발급한 코드의 발급자 표시 (㉚ · Step 3 성공 · Step 4) */
const ADMIN_ISSUER_LABEL = '운영자';
/** 발급한 수호집사가 탈퇴한 코드의 발급자 표시 (탈퇴하면 닉네임이 NULL, 01 §6.7) */
const WITHDRAWN_ISSUER_LABEL = '탈퇴한 사용자';

/** 코드가 틀림 · 이미 사용 · 회수 · 형식 오류 — 모두 같은 400 (04 §6.15) */
function invalidInviteCode() {
  return new BadRequestException({
    code: ERROR_CODE.INVALID_INVITE_CODE,
    message: ERROR_DEFINITIONS.INVALID_INVITE_CODE.message,
  });
}

/** 이미 수호집사의 승급 요청 (Figma 06 구역 "서버는 이미 수호집사의 승급 요청을 거절해요") */
function alreadyGuardian() {
  return new ConflictException({
    code: ERROR_CODE.ALREADY_GUARDIAN,
    message: ERROR_DEFINITIONS.ALREADY_GUARDIAN.message,
  });
}

function alreadyPending() {
  return new ConflictException({
    code: ERROR_CODE.APPLICATION_ALREADY_PENDING,
    message: ERROR_DEFINITIONS.APPLICATION_ALREADY_PENDING.message,
  });
}

/**
 * DB 오류가 "심사 중 신청 부분 유니크(uq_guardian_applications_pending)" 위반인지.
 * 오류 모양은 A의 oauth-login.service.ts와 같아요: sqlState '23505', constraint는 이름 뒤에 해시가 붙어요.
 */
function isPendingUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { sqlState, constraint } = error as { sqlState?: unknown; constraint?: unknown };
  return (
    sqlState === '23505' &&
    typeof constraint === 'string' &&
    constraint.startsWith('uq_guardian_applications_pending')
  );
}

/** 카카오로 확인되지 않는 동네 (C verifyRegion이 null) — 2026-12-23 사용자 결정, 새 code 없이 기본 BAD_REQUEST */
function invalidRegion() {
  return new BadRequestException('동네를 다시 선택해 주세요.');
}

/** 확인된 동네 배열 → C setInitial 모양 (slot은 요청 순서대로 1, 2) */
function toInitialRegions(regions: VerifiedRegion[]) {
  return regions.map(({ regionCode, regionName, lat, lng }, index) => ({
    slot: (index + 1) as 1 | 2,
    regionCode,
    regionName,
    lat,
    lng,
  }));
}

@Injectable()
export class GuardianApplicationService {
  readonly #logger = new Logger(GuardianApplicationService.name);

  constructor(
    private readonly guardianRepository: GuardianRepository,
    private readonly notificationService: NotificationService,
    private readonly usersService: UsersService,
    private readonly neighborhoodService: NeighborhoodService,
    private readonly inviteCodeService: InviteCodeService,
    private readonly prismaService: PrismaService,
    private readonly neighborhoodSearch: NeighborhoodSearchService,
    private readonly s3Storage: S3StorageService,
  ) {}

  // ── 승급 API (04 §8.3, 2026-12-23) ─────────────────────────

  /**
   * 코드 확인 — Figma `인증하기`. 코드를 쓰지 않아요(04 §6.15 · §8.3 16번, 05 §6.8 `check`).
   * 이미 수호집사면 409, 쓸 수 없는 코드면 400 INVALID_INVITE_CODE.
   */
  async checkInviteCode(
    user: RequestUser,
    rawCode: string,
  ): Promise<PostGuardianInviteCodesCheckResponseDto> {
    if (user.role !== 'BUTLER') throw alreadyGuardian();
    const code = normalizeInviteCode(rawCode);
    if (!code) throw invalidInviteCode();

    const result = await this.prismaService.db.transaction((tx) =>
      this.inviteCodeService.check(tx, code),
    );
    if (!result) throw invalidInviteCode();
    // 닉네임이 없는 경우의 표시 (04 §6.15 발급자 표시)
    // - 운영자 코드 → `운영자`
    // - 수호집사 코드인데 닉네임 없음 → 발급자 탈퇴(탈퇴 시 nickname NULL, 가입 때는 항상 자동 닉네임) → `탈퇴한 사용자`
    // issuerType도 함께 내려 프론트가 ㉚ 문구를 고르게 해요(닉네임이 `운영자`인 사용자와 구분, 2026-12-23 사용자 결정)
    if (result.issuerType === 'ADMIN') {
      return { issuerType: 'ADMIN', issuerNickname: ADMIN_ISSUER_LABEL };
    }
    if (result.issuerNickname === null) {
      return { issuerType: 'WITHDRAWN', issuerNickname: WITHDRAWN_ISSUER_LABEL };
    }
    return { issuerType: 'USER', issuerNickname: result.issuerNickname };
  }

  /**
   * 초대 코드 승급 (위저드 · 승급 A) — 한 트랜잭션: E consume → A promote → C setInitial (04 §6.15).
   * 어느 단계든 실패하면 전부 되돌려요(코드도 다시 UNUSED).
   * 동네는 트랜잭션 전에 카카오로 확인해요 — 틀리면 400, 카카오 장애면 503이고 코드는 쓰지 않아요.
   */
  async promoteByCode(user: RequestUser, dto: PostGuardianPromoteByCodeDto): Promise<void> {
    if (user.role !== 'BUTLER') throw alreadyGuardian();
    const code = normalizeInviteCode(dto.code);
    if (!code) throw invalidInviteCode();
    const regions = await this.#verifyRegions(dto.neighborhoods);

    await this.prismaService.db.transaction(async (tx) => {
      if (!(await this.inviteCodeService.consume(tx, code, user.id))) throw invalidInviteCode();
      // 위 role 확인 뒤 다른 요청(승급 B 승인 등)으로 먼저 수호집사가 되면 false → 롤백
      if (!(await this.usersService.promote(tx, user.id, 'INVITE_CODE'))) throw alreadyGuardian();
      await this.neighborhoodService.setInitial(tx, user.id, toInitialRegions(regions));
    });
  }

  /**
   * 승급 B 신청 — 신청서 · 증빙 사진 행 · 희망 동네 행 저장(동네는 user_neighborhoods에 넣지 않아요, 04 §5.5).
   * 심사 중 신청이 있으면 409. 사진 키는 본인이 올린 것만(02 "권한 확인은 부르는 쪽 책임").
   */
  async apply(
    user: RequestUser,
    dto: PostGuardianApplicationsDto,
  ): Promise<GuardianApplicationDto> {
    if (user.role !== 'BUTLER') throw alreadyGuardian();
    const ownPrefix = `private/evidence/${user.id}/`;
    if (!dto.imageKeys.every((key) => key.startsWith(ownPrefix))) {
      throw new BadRequestException('증빙 사진을 다시 올려 주세요.');
    }
    // 신청할 때 확인한 카카오 값을 저장해요. 승인(approve)은 저장된 값을 복사만 해요.
    const regions = await this.#verifyRegions(dto.neighborhoods);

    try {
      return await this.prismaService.db.transaction(async (tx) => {
        if (await this.guardianRepository.findPendingByUser(tx, user.id)) throw alreadyPending();
        const id = await this.guardianRepository.createApplication(tx, {
          userId: user.id,
          intro: dto.intro,
          imageKeys: dto.imageKeys,
          regions,
        });
        return this.#loadApplication(tx, id);
      });
    } catch (error) {
      // 동시에 두 번 눌러 위 확인을 둘 다 지나면 DB 부분 유니크가 하나만 남겨요
      if (isPendingUniqueViolation(error)) throw alreadyPending();
      throw error;
    }
  }

  /** 내 심사 중 신청 (접수 완료 화면 99:149 · 103:2). 없으면 application: null */
  async getMyPendingApplication(userId: number): Promise<GetGuardianApplicationsMeResponseDto> {
    return this.prismaService.db.transaction(async (tx) => {
      const pending = await this.guardianRepository.findPendingByUser(tx, userId);
      return { application: pending ? await this.#loadApplication(tx, pending.id) : null };
    });
  }

  /**
   * 요청의 동네를 C verifyRegion(카카오)으로 확인해 카카오 값으로 바꿔요. 순서는 그대로예요.
   * 서버는 프론트가 보낸 이름 · 좌표를 믿지 않아요(2026-12-23 사용자 결정, C와 합의).
   * DB 트랜잭션 밖에서 불러요(외부 호출 중 잠금을 쥐지 않도록). 카카오 장애 503은 그대로 던져요.
   */
  async #verifyRegions(neighborhoods: NeighborhoodInputDto[]): Promise<VerifiedRegion[]> {
    const verified = await Promise.all(
      neighborhoods.map(({ regionCode, regionName }) =>
        this.neighborhoodSearch.verifyRegion(regionCode, regionName),
      ),
    );
    if (verified.some((region) => region === null)) throw invalidRegion();
    return verified as VerifiedRegion[];
  }

  /** 접수 완료 화면에 필요한 칸을 모아요 */
  async #loadApplication(tx: Tx, applicationId: number): Promise<GuardianApplicationDto> {
    const pending = await this.guardianRepository.findPendingById(tx, applicationId);
    if (!pending) throw new Error(`pending application ${applicationId} not found`);
    const regions = await this.guardianRepository.findApplicationRegions(tx, applicationId);
    const imageCount = await this.guardianRepository.countApplicationImages(tx, applicationId);
    return {
      id: pending.id,
      status: 'PENDING',
      createdAt: toKst(pending.createdAt).format(),
      neighborhoods: regions.map(({ slot, regionName }) => ({ slot, regionName })),
      imageCount,
    };
  }

  // ── 승급 심사 처리 (E A2가 부름, 04 §6.17) ─────────────────

  async approve(tx: Tx, applicationId: number, adminId: number): Promise<void> {
    const approved = await this.guardianRepository.approvePending(tx, applicationId, adminId);
    if (approved.length === 0) {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }

    const [application] = approved;
    const applicant = await this.guardianRepository.findApplicantForReview(tx, application.userId);
    // 승급 A로 이미 수호집사 · 정지 · 탈퇴 (04 §6.17 경합)
    if (!applicant || applicant.status !== 'ACTIVE' || applicant.role !== 'BUTLER') {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }

    // 수호집사로. 바뀐 행이 없으면(위 확인 뒤 승급 A로 먼저 수호집사가 됨) false → 409
    // ⚠️ promote를 setInitial보다 먼저 해요(코드 승급과 같은 순서). 승급 A와 동시에 들어와도
    // 둘 다 users 행을 먼저 잠가서 교착이 없고, 늦은 쪽은 여기서 409로 끝나요.
    // 04 §6.17 승급 B 흐름 그림 · `✅ 순서 promote → setInitial`(2026-12-23)과 같아요.
    const promoted = await this.usersService.promote(tx, application.userId, 'EVIDENCE');
    if (!promoted) {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }

    // 신청 동네 1~2곳을 활동 동네로 + 14일 제한 (C)
    const regions = await this.guardianRepository.findApplicationRegions(tx, applicationId);
    await this.neighborhoodService.setInitial(
      tx,
      application.userId,
      regions.map((region) => ({ ...region, slot: region.slot as 1 | 2 })),
    );

    afterCommit(tx, () =>
      this.notificationService.notify({
        userId: application.userId,
        type: 'PROMOTION_RESULT',
        title: '🌿 수호집사 승급 심사가 끝났어요',
        targetId: null,
        targetName: '승급 신청',
        targetType: 'MY_HOME',
      }),
    );
  }

  async reject(tx: Tx, applicationId: number, adminId: number): Promise<void> {
    const rejected = await this.guardianRepository.rejectPending(tx, applicationId, adminId);
    if (rejected.length === 0) {
      throw new ConflictException({
        code: ERROR_CODE.APPLICATION_STATE_CHANGED,
        message: ERROR_DEFINITIONS.APPLICATION_STATE_CHANGED.message,
      });
    }
    const [application] = rejected; // 409를 지났으니 정확히 1건

    // 심사 중에 승급 A(초대 코드)로 이미 수호집사가 된 사람은 운영자가 신청을 반려로 정리만 해요.
    // 이 사람에게는 심사 결과 알림이 필요 없어서 보내지 않아요(2026-12-28 사용자 결정, 04 §6.17).
    const applicant = await this.guardianRepository.findApplicantForReview(tx, application.userId);
    if (!applicant || applicant.role === 'GUARDIAN_BUTLER') return;

    afterCommit(tx, () =>
      this.notificationService.notify({
        userId: application.userId,
        type: 'PROMOTION_RESULT',
        title: '🌿 수호집사 승급 심사가 끝났어요',
        targetId: null,
        targetName: '승급 신청',
        targetType: 'MY_HOME',
      }),
    );
  }

  // ── 탈퇴 정리 (A 탈퇴가 부름, 01 §6.7 · 04 §9.1) ─────────────

  /**
   * 탈퇴자의 승급 B 신청을 모두 지워요(심사 중 · 승인 · 반려 모두). 신청서 · 증빙 사진 행 · 희망 동네 행.
   * 증빙 사진 파일은 **커밋된 뒤에만** 비공개 버킷에서 지워요. 롤백되면 파일은 그대로 남아요.
   * 알림은 없어요.
   *
   * 커밋 뒤 파일 정리는 두 가지를 서로 따로 해요(하나가 실패해도 다른 하나는 진행):
   *  ① 신청서에 들어간 키를 지워요(`deleteObjects`).
   *  ② 그 사람의 증빙 폴더 `private/evidence/{userId}/`를 통째로 비워요(`deleteByPrefix`, `s3:ListBucket` 필요).
   *     골랐다가 빼거나 신청하지 않은 업로드는 DB에 기록이 없어 ①로는 못 지워서, 신청이 없어도 ②는 해요.
   *     ①을 남겨 두는 건 목록 권한이 빠져도 제출된 사진만은 지우려는 거예요.
   * 실패해도 탈퇴는 이미 커밋됐으니 되돌리지 않고 경고 로그만 남겨요(다시 시도하지 않음).
   * 탈퇴 전의 고른 뒤 버린 업로드는 여기서 다루지 않아요(임시 경로 + 수명 주기 규칙으로 따로 정리할 예정).
   */
  async removeAllByUser(tx: Tx, userId: number): Promise<void> {
    const applicationIds = await this.guardianRepository.findApplicationIdsByUser(tx, userId);

    let imageKeys: string[] = [];
    if (applicationIds.length > 0) {
      // 행을 지우기 전에 키를 읽어요. 지운 뒤에는 파일 위치를 알 수 없어요.
      imageKeys = await this.guardianRepository.findApplicationImageKeys(tx, applicationIds);
      await this.guardianRepository.deleteApplications(tx, applicationIds);
    }

    afterCommit(tx, async () => {
      await this.#deleteSubmittedEvidence(userId, imageKeys);
      await this.#deleteEvidenceFolder(userId);
    });
  }

  /** ① 신청서에 들어간 증빙 사진 키를 지워요. 실패는 로그만 남겨요. */
  async #deleteSubmittedEvidence(userId: number, imageKeys: string[]): Promise<void> {
    if (imageKeys.length === 0) return;
    try {
      const failedKeys = await this.s3Storage.deleteObjects('private', imageKeys);
      if (failedKeys.length > 0) {
        this.#logger.warn(
          `탈퇴자(userId ${userId}) 증빙 사진 ${failedKeys.length}개를 S3에서 지우지 못했어요: ${failedKeys.join(', ')}`,
        );
      }
    } catch (error) {
      this.#logger.warn(`탈퇴자(userId ${userId}) 증빙 사진 삭제 실패: ${String(error)}`);
    }
  }

  /** ② 그 사람의 증빙 폴더를 통째로 비워요. 실패는 로그만 남겨요(보통 s3:ListBucket 권한이 없을 때). */
  async #deleteEvidenceFolder(userId: number): Promise<void> {
    try {
      const failedKeys = await this.s3Storage.deleteByPrefix(
        'private',
        `private/evidence/${userId}/`,
      );
      if (failedKeys.length > 0) {
        this.#logger.warn(
          `탈퇴자(userId ${userId}) 증빙 폴더에서 ${failedKeys.length}개를 지우지 못했어요: ${failedKeys.join(', ')}`,
        );
      }
    } catch (error) {
      this.#logger.warn(`탈퇴자(userId ${userId}) 증빙 폴더 정리 실패: ${String(error)}`);
    }
  }
}
