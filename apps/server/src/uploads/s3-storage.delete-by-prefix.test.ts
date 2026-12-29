// 👤 담당: A(탈퇴가 쓰는 함수) — S3StorageService.deleteByPrefix 시험 (AWS 호출은 가짜)
import 'reflect-metadata';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { S3StorageService } from './s3-storage.service.js';

type Sent = { constructor: { name: string }; input: Record<string, unknown> };

let service: S3StorageService;
const sent: Sent[] = [];
let listPages: Array<{ keys: string[]; next?: string }>;
let deleteErrors: Array<{ Key?: string }>;

beforeEach(() => {
  process.env.S3_PRIVATE_BUCKET = 'test-private';
  sent.length = 0;
  deleteErrors = [];
  listPages = [{ keys: [] }];
  service = new S3StorageService();
  let page = 0;
  (service as unknown as { client: { send: unknown } }).client = {
    send: vi.fn(async (command: Sent) => {
      sent.push(command);
      if (command.constructor.name === 'ListObjectsV2Command') {
        const current = listPages[page++] ?? { keys: [] };
        return {
          Contents: current.keys.map((Key) => ({ Key })),
          IsTruncated: current.next !== undefined,
          NextContinuationToken: current.next,
        };
      }
      return { Errors: deleteErrors };
    }),
  };
});

describe('deleteByPrefix', () => {
  it('접두사 아래 파일을 모두 지우고 실패한 키가 없으면 빈 배열', async () => {
    listPages = [{ keys: ['private/profile/42/a.webp', 'private/profile/42/b.webp'] }];
    const failed = await service.deleteByPrefix('private', 'private/profile/42/');
    expect(failed).toEqual([]);
    const list = sent.find((c) => c.constructor.name === 'ListObjectsV2Command');
    expect(list?.input).toMatchObject({ Bucket: 'test-private', Prefix: 'private/profile/42/' });
    const del = sent.find((c) => c.constructor.name === 'DeleteObjectsCommand');
    expect(del?.input).toMatchObject({
      Delete: {
        Objects: [{ Key: 'private/profile/42/a.webp' }, { Key: 'private/profile/42/b.webp' }],
      },
    });
  });

  it('목록이 여러 쪽이면 끝까지 따라가며 지워요', async () => {
    listPages = [
      { keys: ['private/profile/42/a.webp'], next: 'token-1' },
      { keys: ['private/profile/42/b.webp'] },
    ];
    await service.deleteByPrefix('private', 'private/profile/42/');
    const lists = sent.filter((c) => c.constructor.name === 'ListObjectsV2Command');
    expect(lists).toHaveLength(2);
    expect(lists[1]?.input).toMatchObject({ ContinuationToken: 'token-1' });
    expect(sent.filter((c) => c.constructor.name === 'DeleteObjectsCommand')).toHaveLength(2);
  });

  it('파일이 없으면 삭제 요청을 보내지 않아요', async () => {
    await service.deleteByPrefix('private', 'private/profile/42/');
    expect(sent.some((c) => c.constructor.name === 'DeleteObjectsCommand')).toBe(false);
  });

  it('지우지 못한 키를 돌려줘요', async () => {
    listPages = [{ keys: ['private/profile/42/a.webp'] }];
    deleteErrors = [{ Key: 'private/profile/42/a.webp' }];
    const failed = await service.deleteByPrefix('private', 'private/profile/42/');
    expect(failed).toEqual(['private/profile/42/a.webp']);
  });

  it.each(['', '/', 'private/profile/42', 'private'])(
    '"/"로 끝나지 않거나 너무 짧은 접두사(%j)는 거절해요(넓은 범위 삭제 방지)',
    async (prefix) => {
      await expect(service.deleteByPrefix('private', prefix)).rejects.toThrow();
      expect(sent).toHaveLength(0);
    },
  );
});
