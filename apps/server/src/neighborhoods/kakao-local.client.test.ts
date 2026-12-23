// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/neighborhoods/kakao-local.client.test.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — kakao-local.client.ts (가짜 fetch, 실제 카카오는 부르지 않음)
// 📚 근거 — 03 §6.12
// ══════════════════════════════════════════════════════════════

import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Env } from '../config/env.validation.js';
import { KakaoLocalClient } from './kakao-local.client.js';

const client = (key?: string) =>
  new KakaoLocalClient({ get: () => key } as unknown as ConfigService<Env, true>);

describe('KakaoLocalClient.searchAddress', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('키를 헤더에 담아 요청하고 좌표를 숫자로 바꾼다', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          documents: [{ address_type: 'REGION', x: '126.922', y: '37.5644', address: null }],
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const documents = await client('test-key').searchAddress('연남');

    expect(documents[0]).toMatchObject({ x: 126.922, y: 37.5644 });
    expect(fetchMock.mock.calls[0]![1].headers).toEqual({ Authorization: 'KakaoAK test-key' });
  });

  it('키가 없으면 요청하지 않고 503', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(client(undefined).searchAddress('연남')).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('카카오가 실패하면 503', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));

    await expect(client('test-key').searchAddress('연남')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
