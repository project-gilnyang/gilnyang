// ══════════════════════════════════════════════════════════════
// 👤 담당: D — DB 접근
// 📍 이 파일: apps/server/src/guardian/guardian.repository.ts
// 🔨 상태: rejectPending·approve용 함수 3개 구현(2026-12-17) · 승급 B 신청 저장 · 심사 중 신청 조회 구현(2026-12-23) · 탈퇴용 신청 삭제(removeAllByUser) 구현(2026-12-24).
// 🔗 협력 및 연결 — guardian.controller.ts, guardian.module.ts, guardian.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 6.17 승급 심사 처리 — `GuardianApplicationService.approve` · `reject` (✅ 2026.12.04)
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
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

import { Injectable } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';

/** 반려된 신청 한 건에서 알림에 필요한 칸 */
export interface RejectedApplication {
  id: number;
  userId: number;
}

/** 승인된 신청 한 건에서 다음 처리(동네·승급·알림)에 필요한 칸 */
export interface ApprovedApplication {
  id: number;
  userId: number;
}

/** 신청할 때 고른 동네 한 곳 (C setInitial에 넘길 값) */
export interface ApplicationRegion {
  slot: number;
  regionCode: string;
  regionName: string;
  lat: number;
  lng: number;
}

/** 승인 전에 확인할 신청자 상태 (A의 users, 읽기만) */
export interface ApplicantForReview {
  status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
  role: 'BUTLER' | 'GUARDIAN_BUTLER';
}

/** 심사 중 신청 한 건 (접수 완료 화면용) */
export interface PendingApplication {
  id: number;
  createdAt: Date;
}

/** 새 신청에 저장할 동네 한 곳 (slot은 순서로 정해요) */
export interface NewApplicationRegion {
  regionCode: string;
  regionName: string;
  lat: number;
  lng: number;
}

@Injectable()
export class GuardianRepository {
  /** 심사 중(PENDING)인 신청만 REJECTED로 바꾸고, 바뀐 행을 돌려줘요. 0개면 이미 처리된 신청이에요. */
  async rejectPending(
    tx: Tx,
    applicationId: number,
    adminId: number,
  ): Promise<RejectedApplication[]> {
    return tx.orm.public.GuardianApplication.where({ id: applicationId, status: 'PENDING' })
      .select('id', 'userId')
      .updateAll({ status: 'REJECTED', reviewedByAdminId: adminId, reviewedAt: new Date() });
  }

  /** 심사 중(PENDING)인 신청만 APPROVED로 바꾸고, 바뀐 행을 돌려줘요. 0개면 이미 처리된 신청이에요. */
  async approvePending(
    tx: Tx,
    applicationId: number,
    adminId: number,
  ): Promise<ApprovedApplication[]> {
    return tx.orm.public.GuardianApplication.where({ id: applicationId, status: 'PENDING' })
      .select('id', 'userId')
      .updateAll({ status: 'APPROVED', reviewedByAdminId: adminId, reviewedAt: new Date() });
  }

  /** 신청자의 상태·역할을 같은 트랜잭션에서 읽어요. 없으면 null. */
  async findApplicantForReview(tx: Tx, userId: number): Promise<ApplicantForReview | null> {
    return tx.orm.public.User.where({ id: userId }).select('status', 'role').first();
  }

  // ── 승급 B API용 (2026-12-23) ──────────────────────────────

  /** 그 사람의 심사 중(PENDING) 신청. 없으면 null. (부분 유니크라 많아야 1건) */
  async findPendingByUser(tx: Tx, userId: number): Promise<PendingApplication | null> {
    return tx.orm.public.GuardianApplication.where({ userId, status: 'PENDING' })
      .select('id', 'createdAt')
      .first();
  }

  /** 신청 id로 심사 중 신청 한 건. PENDING이 아니거나 없으면 null. */
  async findPendingById(tx: Tx, applicationId: number): Promise<PendingApplication | null> {
    return tx.orm.public.GuardianApplication.where({ id: applicationId, status: 'PENDING' })
      .select('id', 'createdAt')
      .first();
  }

  /** 그 신청의 증빙 사진 수 */
  async countApplicationImages(tx: Tx, applicationId: number): Promise<number> {
    const images = await tx.orm.public.GuardianApplicationImage.where({ applicationId })
      .select('id')
      .all();
    return images.length;
  }

  /**
   * 승급 B 신청서 · 증빙 사진 행 · 희망 동네 행을 같은 tx에서 만들어요. 새 신청 id를 돌려줘요.
   * 사진 순서는 imageKeys 순서(1부터), 동네 slot은 regions 순서(1부터)예요.
   * 심사 중 신청이 이미 있으면 DB 부분 유니크(uq_guardian_applications_pending)가 막아요(서비스가 409로 바꿔요).
   */
  async createApplication(
    tx: Tx,
    input: { userId: number; intro: string; imageKeys: string[]; regions: NewApplicationRegion[] },
  ): Promise<number> {
    const created = await tx.orm.public.GuardianApplication.create({
      userId: input.userId,
      intro: input.intro,
    });
    for (const [index, imageUrl] of input.imageKeys.entries()) {
      await tx.orm.public.GuardianApplicationImage.create({
        applicationId: created.id,
        imageUrl,
        sortOrder: index + 1,
      });
    }
    for (const [index, region] of input.regions.entries()) {
      await tx.orm.public.GuardianApplicationNeighborhood.create({
        applicationId: created.id,
        slot: index + 1,
        ...region,
      });
    }
    return created.id;
  }

  /** 그 신청의 동네(1~2곳)를 slot 순서로 읽어요. */
  async findApplicationRegions(tx: Tx, applicationId: number): Promise<ApplicationRegion[]> {
    return tx.orm.public.GuardianApplicationNeighborhood.where({ applicationId })
      .select('slot', 'regionCode', 'regionName', 'lat', 'lng')
      .orderBy((n) => n.slot.asc())
      .all();
  }

  // ── 탈퇴 정리용 (A 탈퇴가 removeAllByUser로 부름, 01 §6.7, 2026-12-24) ──

  /** 그 사람의 모든 신청 id. 심사 중 · 승인 · 반려를 가리지 않아요(탈퇴하면 전부 지워요). */
  async findApplicationIdsByUser(tx: Tx, userId: number): Promise<number[]> {
    const applications = await tx.orm.public.GuardianApplication.where({ userId })
      .select('id')
      .all();
    return applications.map((application) => application.id);
  }

  /** 그 신청들의 증빙 사진 S3 키. 행을 지우기 전에 읽어야 파일 위치를 잃지 않아요. */
  async findApplicationImageKeys(tx: Tx, applicationIds: number[]): Promise<string[]> {
    if (applicationIds.length === 0) return [];
    const images = await tx.orm.public.GuardianApplicationImage.where((image) =>
      image.applicationId.in(applicationIds),
    )
      .select('imageUrl')
      .all();
    return images.map((image) => image.imageUrl);
  }

  /**
   * 신청서와 하위 행(증빙 사진 · 희망 동네)을 지워요.
   * DB에 연쇄 삭제(ON DELETE CASCADE)가 있지만, 무엇을 지우는지 코드에서 보이도록 하위 행부터 직접 지워요.
   */
  async deleteApplications(tx: Tx, applicationIds: number[]): Promise<void> {
    if (applicationIds.length === 0) return;
    await tx.orm.public.GuardianApplicationImage.where((image) =>
      image.applicationId.in(applicationIds),
    ).deleteAndCount();
    await tx.orm.public.GuardianApplicationNeighborhood.where((region) =>
      region.applicationId.in(applicationIds),
    ).deleteAndCount();
    await tx.orm.public.GuardianApplication.where((application) =>
      application.id.in(applicationIds),
    ).deleteAndCount();
  }
}
