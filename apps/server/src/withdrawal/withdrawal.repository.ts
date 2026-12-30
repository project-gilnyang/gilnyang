// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 회원 탈퇴 DB 접근
// 📍 이 파일: apps/server/src/withdrawal/withdrawal.repository.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — withdrawal.service.ts
// 📚 근거 — 01 §6.7(탈퇴), §5.2(users·withdrawn_rejoin_blocks·notifications·web_push_subscriptions)
//
// A가 주인인 테이블(users·withdrawn_rejoin_blocks·notifications·web_push_subscriptions)만 바꿔요.
// 모든 함수는 서비스가 넘긴 트랜잭션(tx) 안에서 실행돼요(정책 00 §3.7).
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';
import type { Tx } from '../common/transaction/transaction.types.js';

@Injectable()
export class WithdrawalRepository {
  // 탈퇴할 사용자 행을 읽으면서 트랜잭션이 끝날 때까지 잠가요(FOR NO KEY UPDATE).
  // 같은 사람의 탈퇴 요청이 동시에 와도 한 번만 처리하고, 이때 알림 저장(FOR SHARE)도 기다리게 해요.
  lockUser(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId })
      .select('id', 'status', 'provider', 'socialId', 'profileImageUrl')
      .forNoKeyUpdate()
      .first();
  }

  // users 익명화: 개인정보 칸을 비우고(null로 변경) 행은 남겨요(정책 01 §6.7 표).
  // ACTIVE일 때만 바꾸고, 바뀐 행 수를 돌려줘요(0이면 그새 상태가 바뀐 거예요).
  anonymize(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId, status: 'ACTIVE' }).updateAndCount({
      status: 'WITHDRAWN',
      withdrawnAt: new Date(),
      provider: null,
      socialId: null,
      nickname: null,
      profileImageUrl: null,
    });
  }

  // 재가입 차단 기록 저장: 같은 해시가 이미 있으면(예전 기록이 아직 안 지워진 경우) 만료일 expiresAt 값만 바꿈
  saveRejoinBlock(tx: Tx, rejoinBlockHash: string, expiresAt: Date) {
    return tx.orm.public.WithdrawnRejoinBlock.upsert({
      create: { rejoinBlockHash, expiresAt },
      update: { expiresAt },
      //conflictOn: {}안에 들어가는 컬럼의 값과 동일한 데이터가 들어오는지 확인하는 옵션
      //여기에는 DB의 UNIQUE 제약으로 정해진 컬럼을 정확히 넣어야된다. (틀리면 DB 유니크 오류)
      conflictOn: { rejoinBlockHash },
    });
  }

  removeNotifications(tx: Tx, userId: number) {
    return tx.orm.public.Notification.where({ userId }).deleteAndCount();
  }

  removePushSubscriptions(tx: Tx, userId: number) {
    return tx.orm.public.WebPushSubscription.where({ userId }).deleteAndCount();
  }
}
