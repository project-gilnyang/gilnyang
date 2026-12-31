// 👤 담당: D(업로드 정리 Cron이 쓰는 함수) — S3StorageService.listObjectsPage 시험 (AWS 호출은 가짜)
import 'reflect-metadata';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { S3StorageService } from './s3-storage.service.js';

type Sent = { constructor: { name: string }; input: Record<string, unknown> };

let service: S3StorageService;
let sent: Sent[];
let response: Record<string, unknown>;

beforeEach(() => {
  process.env.S3_PRIVATE_BUCKET = 'test-private';
  sent = [];
  response = { Contents: [] };
  service = new S3StorageService();
  (service as unknown as { client: { send: unknown } }).client = {
    send: vi.fn(async (command: Sent) => {
      sent.push(command);
      return response;
    }),
  };
});

describe('listObjectsPage', () => {
  it('버킷 · 접두사 · 책갈피를 넘기고 키와 올린 시각을 돌려줘요', async () => {
    const at = new Date('2027-01-01T00:00:00Z');
    response = {
      Contents: [{ Key: 'private/spot/2/a.webp', LastModified: at }],
      IsTruncated: true,
      NextContinuationToken: 'next-1',
    };
    const page = await service.listObjectsPage('private', 'private/spot/', 'token-0');
    expect(sent[0]?.constructor.name).toBe('ListObjectsV2Command');
    expect(sent[0]?.input).toMatchObject({
      Bucket: 'test-private',
      Prefix: 'private/spot/',
      ContinuationToken: 'token-0',
    });
    expect(page).toEqual({
      objects: [{ key: 'private/spot/2/a.webp', lastModified: at }],
      nextToken: 'next-1',
    });
  });

  it('마지막 쪽이면 nextToken이 없어요', async () => {
    response = { Contents: [], IsTruncated: false };
    const page = await service.listObjectsPage('private', 'private/spot/');
    expect(page).toEqual({ objects: [] });
  });

  it('키나 올린 시각이 없는 항목은 빼요', async () => {
    const at = new Date('2027-01-01T00:00:00Z');
    response = {
      Contents: [
        { Key: 'private/spot/2/a.webp' },
        { LastModified: at },
        { Key: 'private/spot/2/b.webp', LastModified: at },
      ],
    };
    const page = await service.listObjectsPage('private', 'private/spot/');
    expect(page.objects.map((o) => o.key)).toEqual(['private/spot/2/b.webp']);
  });

  it('"폴더/" 모양이 아닌 접두사는 거절해요', async () => {
    await expect(service.listObjectsPage('private', 'private/spot')).rejects.toThrow();
    await expect(service.listObjectsPage('private', '/')).rejects.toThrow();
    expect(sent).toHaveLength(0);
  });
});
