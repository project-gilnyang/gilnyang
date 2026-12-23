// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (다른 담당이 부르는 공유 함수)
// 📍 이 파일: apps/server/src/feeding-spots/spot-core.service.ts
// 🔨 상태: 구현(2026-12-22) — canView · changeFeedCount. 단위 테스트는 가짜 저장소 기준, 3km 경계 · 누적 수는 공용 DB 통합 테스트 확인(2026-12-22, test/c-feeding-spots.itest.test.ts).
// 🔗 협력 및 연결 — spot-core.module.ts(export), feeding-spots.repository.ts, feeding-spots.types.ts. 부르는 곳: D feeding-sos · care-logs.
// 📚 근거 — 00 §6.1~6.2, 03 §6.4(canView) · §6.10(changeFeedCount) · §10 담당 간 계약
//
// 이름이 SpotCoreService인 이유: 정책 00·03의 함수 표가 두 함수를 SpotCoreService로 적었어요.
import { Injectable } from '@nestjs/common';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { SpotForView } from './feeding-spots.types.js';

@Injectable()
export class SpotCoreService {
  constructor(private readonly repository: FeedingSpotsRepository) {}

  /**
   * 이 사람이 이 밥자리를 볼 수 있나요? (정책 03 §6.4) 판단은 이 함수 하나로만 해요.
   * 부르는 곳: D SOS 상세·수락, C 밥자리 상세
   * 작성자 본인은 항상 true(삭제·숨김 처리는 화면이 따로). 그 밖의 규칙(삭제·숨김·작성자 ACTIVE·3km)은
   * nearby와 같은 SQL 하나로 판단해요. 넘겨받은 값이 아니라 DB에 저장된 값을 봐요.
   */
  async canView(user: RequestUser, spot: SpotForView): Promise<boolean> {
    if (spot.authorId === user.id) return true;
    return this.repository.isVisibleToNeighbor(user.id, spot.id);
  }

  /**
   * 누적 급식 수(total_feed_count)를 +1 또는 -1 한다. (정책 03 §6.10)
   * 부르는 곳: D 급식 기록 · SOS 완료 · 완료 취소 (D가 넘긴 tx 안에서, 같은 트랜잭션)
   */
  async changeFeedCount(tx: Tx, spotId: number, delta: 1 | -1): Promise<void> {
    await this.repository.updateFeedCount(tx, spotId, delta);
  }
}
