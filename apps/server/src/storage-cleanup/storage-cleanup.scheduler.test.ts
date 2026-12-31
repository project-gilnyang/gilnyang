// 👤 담당: D — 업로드 정리 Cron 시험 (S3 · DB는 가짜)
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { S3ObjectPage } from '../uploads/s3-storage.service.js';
import { CLEANUP_MIN_AGE_MS, StorageCleanupScheduler } from './storage-cleanup.scheduler.js';

const SCHEDULE_CRON_OPTIONS = 'SCHEDULE_CRON_OPTIONS';
const NOW = new Date('2027-01-05T19:00:00.000Z'); // 2027-01-06 04:00 KST
const OLD = new Date(NOW.getTime() - CLEANUP_MIN_AGE_MS - 1000); // 24시간 넘음
const RECENT = new Date(NOW.getTime() - CLEANUP_MIN_AGE_MS + 1000); // 24시간 안 됨

/** 폴더 접두사별 목록 쪽들. 없는 폴더는 빈 목록. */
let pages: Record<string, S3ObjectPage[]>;
let referenced: Set<string>;
let deleteFails: string[];
let s3: {
  listObjectsPage: ReturnType<typeof vi.fn>;
  deleteObjects: ReturnType<typeof vi.fn>;
};
let repository: { findReferencedKeys: ReturnType<typeof vi.fn> };
let logs: { log: string[]; warn: string[]; error: string[] };

function makeScheduler(nodeEnv = 'production'): StorageCleanupScheduler {
  const config = { get: vi.fn(() => nodeEnv) };
  return new StorageCleanupScheduler(repository as never, s3 as never, config as never);
}

function deletedKeys(): string[] {
  return s3.deleteObjects.mock.calls.flatMap((call) => call[1] as string[]);
}

beforeEach(() => {
  pages = {};
  referenced = new Set();
  deleteFails = [];
  s3 = {
    listObjectsPage: vi.fn(async (_v: string, prefix: string, token?: string) => {
      const list = pages[prefix] ?? [{ objects: [] }];
      return list[token ? Number(token) : 0] ?? { objects: [] };
    }),
    deleteObjects: vi.fn(async (_v: string, keys: string[]) =>
      keys.filter((key) => deleteFails.includes(key)),
    ),
  };
  repository = {
    findReferencedKeys: vi.fn(
      async (keys: string[]) => new Set(keys.filter((key) => referenced.has(key))),
    ),
  };
  logs = { log: [], warn: [], error: [] };
  vi.spyOn(Logger.prototype, 'log').mockImplementation(
    (m: unknown) => void logs.log.push(String(m)),
  );
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(
    (m: unknown) => void logs.warn.push(String(m)),
  );
  vi.spyOn(Logger.prototype, 'error').mockImplementation(
    (m: unknown) => void logs.error.push(String(m)),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('운영에서만 실행', () => {
  it('development · test에서는 S3를 건드리지 않아요', async () => {
    await makeScheduler('development').cleanupUnusedUploads();
    await makeScheduler('test').cleanupUnusedUploads();
    expect(s3.listObjectsPage).not.toHaveBeenCalled();
    expect(s3.deleteObjects).not.toHaveBeenCalled();
  });

  it('production이면 세 폴더를 모두 훑어요', async () => {
    await makeScheduler('production').cleanupUnusedUploads();
    const prefixes = s3.listObjectsPage.mock.calls.map((call) => [call[0], call[1]]);
    expect(prefixes).toEqual([
      ['private', 'private/profile/'],
      ['private', 'private/spot/'],
      ['private', 'private/evidence/'],
    ]);
  });

  it('매일 04:00 KST로 등록돼 있어요', () => {
    const options = Reflect.getMetadata(
      SCHEDULE_CRON_OPTIONS,
      StorageCleanupScheduler.prototype.cleanupUnusedUploads,
    ) as { cronTime: string; timeZone: string };
    expect(options.cronTime).toBe('0 4 * * *');
    expect(options.timeZone).toBe('Asia/Seoul');
  });
});

describe('지우는 것 · 지우지 않는 것', () => {
  it('24시간 지났고 DB에 없는 키만 지워요', async () => {
    pages['private/profile/'] = [
      {
        objects: [
          { key: 'private/profile/1/unused.webp', lastModified: OLD },
          { key: 'private/profile/1/in-use.webp', lastModified: OLD },
          { key: 'private/profile/1/recent.webp', lastModified: RECENT },
        ],
      },
    ];
    referenced = new Set(['private/profile/1/in-use.webp']);
    await makeScheduler().run(NOW);
    expect(deletedKeys()).toEqual(['private/profile/1/unused.webp']);
    // 24시간이 안 된 파일은 DB에 물어보지도 않아요
    expect(repository.findReferencedKeys).toHaveBeenCalledWith([
      'private/profile/1/unused.webp',
      'private/profile/1/in-use.webp',
    ]);
  });

  it('딱 24시간 된 파일은 지우고, 1초 모자라면 남겨요', async () => {
    pages['private/spot/'] = [
      {
        objects: [
          {
            key: 'private/spot/2/exact.webp',
            lastModified: new Date(NOW.getTime() - CLEANUP_MIN_AGE_MS),
          },
          {
            key: 'private/spot/2/almost.webp',
            lastModified: new Date(NOW.getTime() - CLEANUP_MIN_AGE_MS + 1),
          },
        ],
      },
    ];
    await makeScheduler().run(NOW);
    expect(deletedKeys()).toEqual(['private/spot/2/exact.webp']);
  });

  it('기준은 24시간이에요: 23시간 전 파일은 남기고 25시간 전 파일은 지워요', async () => {
    const hour = 60 * 60 * 1000;
    pages['private/profile/'] = [
      {
        objects: [
          { key: 'private/profile/1/h23.webp', lastModified: new Date(NOW.getTime() - 23 * hour) },
          { key: 'private/profile/1/h25.webp', lastModified: new Date(NOW.getTime() - 25 * hour) },
        ],
      },
    ];
    await makeScheduler().run(NOW);
    expect(deletedKeys()).toEqual(['private/profile/1/h25.webp']);
  });

  it('업로드 키 모양이 아니면 손대지 않아요', async () => {
    pages['private/evidence/'] = [
      {
        objects: [
          { key: 'private/evidence/3/ok.webp', lastModified: OLD },
          { key: 'private/evidence/abc/x.webp', lastModified: OLD }, // userId가 숫자가 아님
          { key: 'private/evidence/3/x.png', lastModified: OLD }, // webp 아님
          { key: 'private/evidence/3/sub/x.webp', lastModified: OLD }, // 한 단계 더 들어감
          { key: 'private/evidence/', lastModified: OLD }, // 폴더 표시
        ],
      },
    ];
    await makeScheduler().run(NOW);
    expect(deletedKeys()).toEqual(['private/evidence/3/ok.webp']);
  });

  it('지울 후보가 없으면 DB · 삭제를 부르지 않아요', async () => {
    pages['private/profile/'] = [
      { objects: [{ key: 'private/profile/1/recent.webp', lastModified: RECENT }] },
    ];
    await makeScheduler().run(NOW);
    expect(repository.findReferencedKeys).not.toHaveBeenCalled();
    expect(s3.deleteObjects).not.toHaveBeenCalled();
  });

  it('모두 쓰는 중이면 지우지 않아요', async () => {
    pages['private/spot/'] = [{ objects: [{ key: 'private/spot/2/a.webp', lastModified: OLD }] }];
    referenced = new Set(['private/spot/2/a.webp']);
    await makeScheduler().run(NOW);
    expect(s3.deleteObjects).not.toHaveBeenCalled();
  });

  it('목록이 여러 쪽이면 끝까지 따라가요', async () => {
    pages['private/spot/'] = [
      { objects: [{ key: 'private/spot/2/a.webp', lastModified: OLD }], nextToken: '1' },
      { objects: [{ key: 'private/spot/2/b.webp', lastModified: OLD }] },
    ];
    await makeScheduler().run(NOW);
    const spotCalls = s3.listObjectsPage.mock.calls.filter((call) => call[1] === 'private/spot/');
    expect(spotCalls.map((call) => call[2])).toEqual([undefined, '1']);
    expect(deletedKeys()).toEqual(['private/spot/2/a.webp', 'private/spot/2/b.webp']);
  });
});

describe('실패 처리', () => {
  it('DB 조회가 실패하면 그 폴더는 지우지 않고, 다른 폴더는 계속해요', async () => {
    pages['private/profile/'] = [
      { objects: [{ key: 'private/profile/1/a.webp', lastModified: OLD }] },
    ];
    pages['private/spot/'] = [{ objects: [{ key: 'private/spot/2/b.webp', lastModified: OLD }] }];
    repository.findReferencedKeys.mockImplementationOnce(async () => {
      throw new Error('db down');
    });
    await expect(makeScheduler().run(NOW)).resolves.toBeUndefined();
    expect(deletedKeys()).toEqual(['private/spot/2/b.webp']);
    expect(logs.error.some((m) => m.includes('profile'))).toBe(true);
    expect(logs.error.some((m) => m.includes('일부 실패'))).toBe(true);
    expect(logs.log.some((m) => m.includes('[storage-cleanup] 완료'))).toBe(false);
  });

  it('S3 목록 조회가 실패해도 예외를 던지지 않아요', async () => {
    s3.listObjectsPage.mockRejectedValue(new Error('AccessDenied'));
    await expect(makeScheduler().run(NOW)).resolves.toBeUndefined();
    expect(s3.deleteObjects).not.toHaveBeenCalled();
    expect(logs.error.some((m) => m.includes('일부 실패'))).toBe(true);
  });

  it('일부 파일 삭제가 실패하면 경고로 개수를 남겨요', async () => {
    pages['private/profile/'] = [
      {
        objects: [
          { key: 'private/profile/1/a.webp', lastModified: OLD },
          { key: 'private/profile/1/b.webp', lastModified: OLD },
        ],
      },
    ];
    deleteFails = ['private/profile/1/b.webp'];
    await makeScheduler().run(NOW);
    expect(logs.warn).toEqual([
      '[storage-cleanup] 완료(일부 파일 삭제 실패, 다음 날 다시 시도) — 확인 2 · 대상 2 · 삭제 1 · 실패 1',
    ]);
  });

  it('모두 성공하면 완료 로그에 개수를 남겨요', async () => {
    pages['private/profile/'] = [
      {
        objects: [
          { key: 'private/profile/1/a.webp', lastModified: OLD },
          { key: 'private/profile/1/b.webp', lastModified: RECENT },
        ],
      },
    ];
    await makeScheduler().run(NOW);
    expect(logs.log).toEqual(['[storage-cleanup] 완료 — 확인 2 · 대상 1 · 삭제 1 · 실패 0']);
    expect(logs.error).toEqual([]);
  });
});
