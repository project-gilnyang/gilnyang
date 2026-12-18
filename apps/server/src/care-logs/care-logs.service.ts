// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 비즈니스 정책
// 📍 이 파일: apps/server/src/care-logs/care-logs.service.ts
// 🔨 상태: removeTodayBySpot 구현(2026-12-17), API 함수는 미구현.
// 🔗 협력 및 연결 — care-logs.controller.ts, care-logs.module.ts, care-logs.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 04 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 하루 밥자리당 기록 1개; KST DATE; SOS_NEIGHBOR 직접 해제 금지; 메모 0자는 삭제.
// GET /api/v1/care-logs/calendar | 가드 M, A, G, S | 달력 범위 + 주황 점 날짜
// GET /api/v1/care-logs?date= | 가드 M, A, G, S | 그날 밥자리 · 급식 상태 · 메모 · `hasEverCreatedSpot`
// POST /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 기록 (`targetDate` ≠ 오늘이면 `400`)
// DELETE /api/v1/feeding-spots/:spotId/care-log | 가드 M, A, G, S | 오늘 급식 해제 (`SOS_NEIGHBOR`는 불가)
// PUT /api/v1/feeding-spots/:spotId/care-memo | 가드 M, A, G, S | 오늘 메모 저장 · 수정 · 0자 삭제
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SosService.closeActiveBySpot(tx, spotId, reason)` | 그 밥자리 활성 SOS 마감 | **함수 안**: 수락자 `SOS_CLOSED` | C 삭제 · 탈퇴 처리, C `A6`
// `SosService.closeActiveByRequester(tx, userId, reason)` | 그 사람이 요청한 활성 SOS 모두 마감 | **함수 안**: 수락자 `SOS_CLOSED` | A `A3` 정지
// `SosService.reopenByAcceptor(tx, userId)` | 그 사람이 수락한 SOS를 `OPEN`으로 | **함수 안**: 요청자 `SOS_REOPENED` | A 탈퇴 · `A3` 정지
// `SosService.getSpotSosView(viewer, spotId)` | 밥자리 화면용 SOS 정보 `view` (읽기 전용) | 없음 | C 밥자리 상세
// `CareLogService.removeTodayBySpot(tx, spotId)` | 그 밥자리 오늘 급식 기록 · 메모 삭제, `{ removedLog }` 반환 | 없음 | C 밥자리 삭제 · 탈퇴 처리
// `GuardianApplicationService.approve` / `reject(tx, id, adminId)` | 승급 B 심사 처리 (승인 시 C `setInitial` + A `promote`) | **함수 안**: 신청자 `PROMOTION_RESULT` | E `A2`
// `GuardianApplicationService.removeAllByUser(tx, userId)` | 탈퇴자의 승급 B 신청 · 증빙 사진 · 희망 동네 삭제, 사진 파일은 커밋 후 S3 삭제 | 없음 | A 탈퇴
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CareLogsRepository } from './care-logs.repository.js';
import { countGraphemes, ERROR_CODE, TEXT_LENGTH, todayKst } from '@gilnyang/shared';
import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import {
  PutFeedingSpotsSpotIdCareMemoDto,
  PutFeedingSpotsSpotIdCareMemoResponseDto,
} from './dto/put-feeding-spots-spotid-care-memo.dto.js';

/** removeTodayBySpot의 결과. C가 누적 급식 수를 줄일지(-1) 판단할 때 써요(정책 04 §9.1). */
export interface RemoveTodayResult {
  /** 오늘 급식 기록(care_logs)이 실제로 지워졌으면 true */
  removedLog: boolean;
}

// @Injectable(): NestJS가 이 클래스를 하나만 만들어 두고, 필요한 곳(생성자)에 넣어 줘요.
// 클래스 이름은 정책 문서의 이름(CareLogService)을 그대로 써요. 파일 이름과 달라도 괜찮아요.
@Injectable()
export class CareLogService {
  constructor(
    private readonly careLogsRepository: CareLogsRepository,
    private readonly prismaService: PrismaService,
  ) {}

  /**
   * 밥자리의 오늘(KST) 급식 기록과 돌봄 메모를 지워요. (정책 04 §9.1)
   * 부르는 곳: C 밥자리 삭제 · softDeleteAllByAuthor (같은 트랜잭션 안에서)
   * 급식 기록을 지웠으면 removedLog: true → C가 누적 급식 수를 -1 해요.
   */
  async removeTodayBySpot(tx: Tx, spotId: number): Promise<RemoveTodayResult> {
    const today = todayKst();
    const deletedLogCount = await this.careLogsRepository.deleteLogBySpotAndDate(tx, spotId, today);
    await this.careLogsRepository.deleteMemoBySpotAndDate(tx, spotId, today);
    return { removedLog: deletedLogCount > 0 };
  }

  async saveMemo(
    userId: number,
    spotId: number,
    dto: PutFeedingSpotsSpotIdCareMemoDto,
  ): Promise<PutFeedingSpotsSpotIdCareMemoResponseDto> {
    const today = todayKst();
    if (dto.targetDate !== today) {
      throw new BadRequestException({ code: ERROR_CODE.DATE_CHANGED });
    }
    if (countGraphemes(dto.content) > TEXT_LENGTH.careMemo.max) {
      throw new BadRequestException();
    }
    return this.prismaService.db.transaction(async (tx: Tx) => {
      if ((await this.careLogsRepository.findMySpot(tx, userId, spotId)) === null) {
        throw new NotFoundException();
      }
      if (dto.content.length === 0) {
        await this.careLogsRepository.deleteMemoBySpotAndDate(tx, spotId, today);
        return { memo: null };
      }
      const saved = await this.careLogsRepository.upsertMemo(
        tx,
        spotId,
        userId,
        today,
        dto.content,
      );
      return { memo: { content: saved.content } };
    });
  }
}
