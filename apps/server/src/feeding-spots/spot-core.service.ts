// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (다른 담당이 부르는 공유 함수)
// 📍 이 파일: apps/server/src/feeding-spots/spot-core.service.ts
// 🔨 상태: 공유 함수 스텁(canView · changeFeedCount) — 실제 구현은 정책 일정을 따라요.
// 🔗 협력 및 연결 — feeding-spots.module.ts(export), feeding-spots.types.ts
// 📚 근거 — 00 §6.1~6.2, 03 §6.4(canView) · §6.10(changeFeedCount) · §10 담당 간 계약
//
// 이름이 SpotCoreService인 이유: 정책 00·03의 함수 표가 두 함수를 SpotCoreService로 적었어요.
// (SpotService는 feeding-spots.service.ts. 두 파일의 머리말 주석에는 SpotService로 적혀 있어 정책과 다르니 확인이 필요해요.)
import { Injectable } from '@nestjs/common';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { SpotForView } from './feeding-spots.types.js';

@Injectable()
export class SpotCoreService {
  /**
   * 이 사람이 이 밥자리를 볼 수 있나요? (정책 03 §6.4)
   * 부르는 곳: D SOS 상세·수락, C 밥자리 상세·nearby
   * 규칙(실구현 때): 작성자 본인은 항상 true(삭제·숨김 처리는 화면이 따로) / 그 밖은 내 활동 동네 3km 안
   *   + 숨김 아님 + 삭제 아님 + 작성자 ACTIVE. 판단은 이 함수 하나로만 한다.
   *
   * 🚧 스텁: 아직 판단하지 않고 항상 false(못 봄)를 돌려준다.
   *    일부러 false인 이유: 구현 전에 배포돼도 밥자리가 새어 나가지 않게(닫는 쪽이 안전).
   *    D가 SOS 화면을 시험할 때 true가 필요하면 C에게 말해 준다.
   */
  async canView(_user: RequestUser, _spot: SpotForView): Promise<boolean> {
    return false;
  }

  /**
   * 누적 급식 수(total_feed_count)를 +1 또는 -1 한다. (정책 03 §6.10)
   * 부르는 곳: D 급식 기록 · SOS 완료 · 완료 취소 (D가 넘긴 tx 안에서, 같은 트랜잭션)
   * 규칙(실구현 때): GREATEST(0, total_feed_count + delta)로 0 아래로 내려가지 않게.
   *
   * 🚧 스텁: 아직 아무것도 바꾸지 않는다. D가 호출 코드를 먼저 쓸 수 있게 하려는 거다.
   */
  async changeFeedCount(_tx: Tx, _spotId: number, _delta: 1 | -1): Promise<void> {
    return;
  }
}
