// afterCommit 단위 테스트 — DB 없이 가짜 db로 확인해요.
// 가짜 db.transaction은 Prisma처럼 "콜백이 끝나면 커밋('commit' 기록), 콜백이 던지면 롤백('rollback' 기록)"을 흉내 내요.
// 실제 DB에서의 동작은 별도 확인이 필요해요(임시 스크립트).
//
// 💡 다른 담당(D 등)이 서비스 테스트에서 afterCommit을 쓸 때의 예시도 겸해요:
//    가짜 db를 만들고 enableAfterCommit(db)를 적용한 뒤, 서비스에 그 db를 가진 PrismaService 대역을 넣어요.

import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { afterCommit, enableAfterCommit } from './after-commit.js';
import type { Tx } from './transaction.types.js';

type FakeTx = { name: string; transaction: (fn: (inner: FakeTx) => Promise<unknown>) => unknown };

function createFakeDb() {
  const events: string[] = [];
  const optionsSeen: unknown[] = [];
  const db = {
    orm: { marker: 'orm' },
    close: vi.fn(),
    async transaction<R>(fn: (tx: FakeTx) => Promise<R>, options?: unknown): Promise<R> {
      optionsSeen.push(options);
      const tx: FakeTx = {
        name: 'outer',
        // 안쪽(savepoint) 트랜잭션은 다른 객체예요(Prisma도 새 객체를 만들어요).
        transaction: (inner) => inner({ ...tx, name: 'inner' }),
      };
      try {
        const result = await fn(tx);
        events.push('commit');
        return result;
      } catch (error) {
        events.push('rollback');
        throw error;
      }
    },
  };
  return { db, events, optionsSeen };
}

const asTx = (tx: FakeTx) => tx as unknown as Tx;

describe('afterCommit', () => {
  let errorLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('커밋된 뒤에, 등록한 순서대로 실행해요', async () => {
    const { db, events } = createFakeDb();
    enableAfterCommit(db);

    await db.transaction(async (tx) => {
      afterCommit(asTx(tx), () => void events.push('first'));
      afterCommit(asTx(tx), async () => void events.push('second'));
      events.push('body');
    });

    expect(events).toEqual(['body', 'commit', 'first', 'second']);
  });

  it('콜백의 반환값을 그대로 돌려줘요', async () => {
    const { db } = createFakeDb();
    enableAfterCommit(db);

    await expect(db.transaction(async () => 42)).resolves.toBe(42);
  });

  it('롤백되면 실행하지 않고 오류를 그대로 던져요', async () => {
    const { db, events } = createFakeDb();
    enableAfterCommit(db);
    const boom = new Error('boom');

    await expect(
      db.transaction(async (tx) => {
        afterCommit(asTx(tx), () => void events.push('never'));
        throw boom;
      }),
    ).rejects.toBe(boom);

    expect(events).toEqual(['rollback']);
  });

  it('커밋 자체가 실패하면(Prisma가 던짐) 실행하지 않아요', async () => {
    const events: string[] = [];
    const commitError = new Error('commit failed');
    const db = {
      async transaction<R>(fn: (tx: FakeTx) => Promise<R>): Promise<R> {
        await fn({ name: 'outer' } as FakeTx);
        throw commitError; // fn은 끝났지만 커밋이 실패한 경우
      },
    };
    enableAfterCommit(db);

    await expect(
      db.transaction(async (tx) => {
        afterCommit(asTx(tx), () => void events.push('never'));
      }),
    ).rejects.toBe(commitError);

    expect(events).toEqual([]);
  });

  it('등록한 함수가 실패하면 로그만 남기고, 결과는 그대로 돌려주고, 다음 함수는 계속 실행해요', async () => {
    const { db, events } = createFakeDb();
    enableAfterCommit(db);

    const result = await db.transaction(async (tx) => {
      afterCommit(asTx(tx), () => {
        throw new Error('push failed');
      });
      afterCommit(asTx(tx), async () => {
        throw new Error('async failed');
      });
      afterCommit(asTx(tx), () => void events.push('still-runs'));
      return 'saved';
    });

    expect(result).toBe('saved');
    expect(events).toEqual(['commit', 'still-runs']);
    expect(errorLog).toHaveBeenCalledTimes(2);
  });

  it('남이 넘겨준 tx에도 등록할 수 있어요', async () => {
    const { db, events } = createFakeDb();
    enableAfterCommit(db);

    // D의 closeActiveBySpot(tx, ...)처럼, 다른 함수가 받은 tx에 등록하는 경우
    const closeActiveBySpot = async (tx: Tx) => {
      afterCommit(tx, () => void events.push('notified'));
    };

    await db.transaction(async (tx) => {
      await closeActiveBySpot(asTx(tx));
      events.push('body');
    });

    expect(events).toEqual(['body', 'commit', 'notified']);
  });

  it('트랜잭션마다 목록이 따로예요', async () => {
    const { db, events } = createFakeDb();
    enableAfterCommit(db);

    await db.transaction(async (tx) => afterCommit(asTx(tx), () => void events.push('A')));
    await expect(
      db.transaction(async (tx) => {
        afterCommit(asTx(tx), () => void events.push('B'));
        throw new Error('rollback B');
      }),
    ).rejects.toThrow('rollback B');

    expect(events).toEqual(['commit', 'A', 'rollback']);
  });

  it('감싼 db.transaction이 연 트랜잭션이 아니면 등록 오류를 던져요', () => {
    expect(() => afterCommit({} as Tx, () => undefined)).toThrow('afterCommit');
  });

  it('안쪽(중첩) tx에 등록하면 오류를 던져요', async () => {
    const { db, events } = createFakeDb();
    enableAfterCommit(db);

    await expect(
      db.transaction(async (tx) => {
        await tx.transaction(async (inner) => {
          afterCommit(asTx(inner), () => void events.push('never'));
        });
      }),
    ).rejects.toThrow('afterCommit');

    expect(events).toEqual(['rollback']);
  });

  it('커밋이 끝난 뒤에는 같은 tx로 다시 등록할 수 없어요', async () => {
    const { db } = createFakeDb();
    enableAfterCommit(db);
    let leaked: FakeTx | undefined;

    await db.transaction(async (tx) => {
      leaked = tx;
    });

    expect(() => afterCommit(asTx(leaked as FakeTx), () => undefined)).toThrow('afterCommit');
  });

  it('db의 다른 속성(orm·close)은 그대로이고, 옵션은 원본으로 전달돼요', async () => {
    const { db, optionsSeen } = createFakeDb();
    const { orm, close } = db;
    enableAfterCommit(db);

    expect(db.orm).toBe(orm);
    expect(db.close).toBe(close);

    const options = { isolationLevel: 'Serializable', timeout: 5000 };
    await db.transaction(async () => undefined, options);
    expect(optionsSeen).toEqual([options]);
  });
});
