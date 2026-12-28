// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (밥자리 삭제)
// 📍 이 파일: apps/server/src/feeding-spots/spot-delete.service.ts
// 🔨 상태: 구현(2026-12-28) — DELETE /feeding-spots/:spotId · 탈퇴자 일괄 삭제
// 🔗 협력 및 연결 — feeding-spots.controller.ts, feeding-spots.service.ts(softDeleteAllByAuthor),
//    D SosService.closeActiveBySpot · CareLogService.removeTodayBySpot, C SpotCoreService.changeFeedCount.
// 📚 근거 — 03 §6.8.
//
// 사진과 지난 급식 기록은 남겨요(삭제한 밥자리 화면 ㉞에서 봐요).
// ══════════════════════════════════════════════════════════════
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';

import { CareLogService } from '../care-logs/care-logs.service.js';
import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { SosService } from '../feeding-sos/feeding-sos.service.js';
import type { ExpectedSosStatus } from './dto/delete-feeding-spots-spotid.dto.js';
import { FeedingSpotsRepository } from './feeding-spots.repository.js';
import { SpotCoreService } from './spot-core.service.js';

/** feeding_spots.id(INT)의 최댓값 */
const MAX_INT = 2_147_483_647;

@Injectable()
export class SpotDeleteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: FeedingSpotsRepository,
    private readonly spotCore: SpotCoreService,
    private readonly sosService: SosService,
    private readonly careLogService: CareLogService,
  ) {}

  /**
   * 내 밥자리를 삭제해요. 남의 것 · 없는 것 · 이미 삭제한 것은 404,
   * 화면이 알던 SOS 상태와 지금이 다르면 아무것도 하지 않고 409예요.
   */
  async delete(user: RequestUser, spotId: number, expected: ExpectedSosStatus): Promise<void> {
    if (spotId < 1 || spotId > MAX_INT) throw new NotFoundException();

    await this.prisma.db.transaction(async (tx: Tx) => {
      // 밥자리 → SOS 순서로 잠가요(D의 SOS 처리와 같은 순서). 확인한 뒤에는 상태가 바뀌지 않아요.
      const spot = await this.repository.lockById(tx, spotId);
      if (spot === null || spot.authorId !== user.id || spot.deletedAt !== null) {
        throw new NotFoundException();
      }
      const current = (await this.repository.lockActiveSosStatus(tx, spotId)) ?? 'NONE';
      if (current !== expected) {
        throw new ConflictException({
          code: ERROR_CODE.STATE_CHANGED,
          message: ERROR_DEFINITIONS.STATE_CHANGED.message,
        });
      }
      await this.remove(tx, spotId);
    });
  }

  /** 작성자의 삭제 전 밥자리를 모두 삭제해요. SOS 상태는 비교하지 않아요. */
  async deleteAllByAuthor(tx: Tx, userId: number): Promise<void> {
    const spotIds = await this.repository.lockIdsByAuthor(tx, userId);
    // 같은 트랜잭션(연결 하나)이라 순서대로 처리해요.
    for (const spotId of spotIds) {
      await this.remove(tx, spotId);
    }
  }

  private async remove(tx: Tx, spotId: number): Promise<void> {
    await this.repository.markDeleted(tx, spotId);
    // 수락자가 있었다면 D 함수가 커밋 뒤에 SOS_CLOSED 알림을 보내요.
    await this.sosService.closeActiveBySpot(tx, spotId, 'SPOT_DELETED');
    const { removedLog } = await this.careLogService.removeTodayBySpot(tx, spotId);
    if (removedLog) {
      await this.spotCore.changeFeedCount(tx, spotId, -1);
    }
  }
}
