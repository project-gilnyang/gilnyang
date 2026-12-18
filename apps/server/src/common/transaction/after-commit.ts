// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 커밋 성공 후에만 콜백 실행
// 📍 이 파일: apps/server/src/common/transaction/after-commit.ts
// 🔨 상태: 구현(2026-12-18) — Vitest로 커밋 후 실행·롤백 시 미실행·실패 시 로그를 확인했어요.
//          실제 DB(db.transaction)에서의 동작은 임시 스크립트로 확인해야 해요(미검증).
// 🔗 협력 및 연결 — database/prisma.service.ts(enableAfterCommit 호출), transaction.types.ts(Tx),
//    notifications/notifications.service.ts(notify는 afterCommit 안에서 호출하는 쪽이 불러요).
// 📚 근거 — 01 §3.8, §6.1(afterCommit 도우미), §6.5(notify는 afterCommit 안에서 호출).
// ══════════════════════════════════════════════════════════════
//
// 🧭 왜 필요한가요?
//    알림은 "DB에 저장이 확정(커밋)된 뒤"에만 보내야 해요. 롤백됐는데 알림이 나가면 안 되니까요.
//    Prisma 8의 db.transaction()에는 "커밋된 뒤 실행" 기능이 없어서, 여기서 감싸서 만들어 줘요.
//
// 🧭 사용법 — 호출하는 쪽은 평소처럼 db.transaction을 그대로 써요(바꿀 코드 없음).
//
//    await this.prisma.db.transaction(async (tx) => {
//      await this.sosRepository.close(tx, sosId);
//      // 커밋된 뒤에만 실행돼요. 롤백되면 실행되지 않아요.
//      afterCommit(tx, () => this.notificationService.notify({ ... }));
//    });
//
// 🧭 동작 규칙 (01 §6.1)
//    - 커밋이 끝난 뒤, 등록한 순서대로 하나씩 실행해요.
//    - 롤백(콜백이나 커밋이 오류)이면 등록한 함수를 모두 버리고 실행하지 않아요. 오류는 그대로 던져요.
//    - 등록한 함수가 실패해도 이미 커밋된 데이터는 그대로 두고, 로그만 남기고, 다음 함수는 계속 실행해요.
//    - 남이 넘겨준 tx에도 등록할 수 있어요(예: D의 closeActiveBySpot(tx, ...) 안). 실행은 트랜잭션을 연 쪽이 커밋할 때 해요.
//
// ⚠️ 제약
//    - 바깥(맨 처음) 트랜잭션의 tx에만 등록해요. tx.transaction(...)으로 연 안쪽(savepoint) tx나,
//      이미 끝난 트랜잭션의 tx, PrismaService를 거치지 않은 tx에 등록하면 오류를 던져요(알림이 조용히 사라지는 일을 막기 위해서예요).
//    - 구현 방식은 정책 예시의 AsyncLocalStorage 대신 "tx 객체별 목록(WeakMap)"이에요. 정책이 세부를 A에게 맡긴 부분이에요.

import { Logger } from '@nestjs/common';

import type { Tx } from './transaction.types.js';

/** 커밋 뒤에 실행할 함수. 동기·비동기 모두 가능해요. */
export type AfterCommitFn = () => void | Promise<void>;

/** db.transaction과 같은 모양(내부에서만 써요). 실제 타입은 Prisma 클라이언트가 그대로 가지고 있어요. */
type RawTransaction = (fn: (tx: Tx) => PromiseLike<unknown>, options?: unknown) => Promise<unknown>;

const logger = new Logger('AfterCommit');

// 열려 있는 트랜잭션(tx)별로 "커밋 뒤에 실행할 함수 목록"을 들고 있어요.
// WeakMap이라 tx가 사라지면 목록도 함께 사라져요.
const pending = new WeakMap<Tx, AfterCommitFn[]>();

/**
 * 트랜잭션이 커밋된 뒤에만 실행할 함수를 등록해요.
 * 롤백되면 실행되지 않아요. 바깥 트랜잭션의 tx에만 쓸 수 있어요(파일 위쪽 제약 참고).
 */
export function afterCommit(tx: Tx, fn: AfterCommitFn): void {
  const list = pending.get(tx);
  if (!list) {
    throw new Error(
      'afterCommit: 등록할 수 없는 tx예요. PrismaService의 db.transaction(...)이 연 바깥 트랜잭션의 tx여야 하고, ' +
        '안쪽(중첩) tx나 이미 커밋·롤백된 트랜잭션의 tx에는 쓸 수 없어요.',
    );
  }
  list.push(fn);
}

/**
 * db.transaction을 "같은 이름·같은 모양"으로 감싸서, 커밋 직후 afterCommit 목록을 실행하게 만들어요.
 * PrismaService 생성자에서 한 번만 불러요. db 객체는 그대로이고 transaction 값만 바뀌어서
 * db.orm·db.close 등 나머지는 영향이 없고, 부르는 쪽 코드도 바뀌지 않아요.
 */
export function enableAfterCommit(db: { transaction: unknown }): void {
  const original = (db.transaction as RawTransaction).bind(db);

  const wrapped: RawTransaction = async (fn, options) => {
    // 이 트랜잭션에서 등록한 tx를 기억해요(콜백 안에서 채워져요).
    const state: { tx?: Tx } = {};

    let result: unknown;
    try {
      result = await original(async (tx) => {
        // 사용자 콜백이 받는 tx와 같은 객체를 등록해요(그래서 동일성이 보장돼요).
        state.tx = tx;
        pending.set(tx, []);
        return fn(tx);
      }, options);
    } catch (error) {
      // 롤백: 등록된 함수는 모두 버리고 실행하지 않아요.
      if (state.tx) pending.delete(state.tx);
      throw error;
    }

    // 여기에 왔다는 건 커밋이 끝났다는 뜻이에요(Prisma가 commit 뒤에 결과를 돌려줘요).
    const callbacks = state.tx ? (pending.get(state.tx) ?? []) : [];
    // 목록을 먼저 지워서, 커밋 뒤에 같은 tx로 또 등록하려 하면 오류가 나게 해요.
    if (state.tx) pending.delete(state.tx);
    await runAfterCommit(callbacks);
    return result;
  };

  Object.defineProperty(db, 'transaction', {
    value: wrapped,
    writable: true,
    configurable: true,
    enumerable: true,
  });
}

// 하나씩 순서대로 실행해요. 실패해도 던지지 않고 로그만 남겨서, 이미 커밋된 데이터와 다음 함수에 영향이 없게 해요.
async function runAfterCommit(callbacks: AfterCommitFn[]): Promise<void> {
  for (const callback of callbacks) {
    try {
      await callback();
    } catch (error) {
      logger.error(
        '커밋 뒤에 실행할 작업이 실패했어요. 이미 커밋된 데이터는 그대로예요.',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
