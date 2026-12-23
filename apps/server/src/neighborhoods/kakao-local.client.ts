// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 카카오 로컬 API 호출
// 📍 이 파일: apps/server/src/neighborhoods/kakao-local.client.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — neighborhood-search.service.ts가 사용. 키는 KAKAO_REST_API_KEY(브라우저 노출 금지).
// 📚 근거 — 03 §6.12
// ══════════════════════════════════════════════════════════════

import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';

import type { Env } from '../config/env.validation.js';

const ADDRESS_SEARCH_URL = 'https://dapi.kakao.com/v2/local/search/address.json';
const PAGE_SIZE = '30';
const TIMEOUT_MS = 5_000;

const responseSchema = z.object({
  documents: z.array(
    z.object({
      address_type: z.string(),
      x: z.coerce.number(),
      y: z.coerce.number(),
      address: z
        .object({
          b_code: z.string(),
          address_name: z.string(),
          region_1depth_name: z.string(),
          region_2depth_name: z.string(),
          region_3depth_name: z.string(),
        })
        .nullish(),
    }),
  ),
});

export type KakaoAddressDocument = z.infer<typeof responseSchema>['documents'][number];

@Injectable()
export class KakaoLocalClient {
  private readonly logger = new Logger(KakaoLocalClient.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async searchAddress(query: string): Promise<KakaoAddressDocument[]> {
    const key = this.config.get('KAKAO_REST_API_KEY', { infer: true });
    if (!key) {
      this.logger.warn('KAKAO_REST_API_KEY가 없어 동네를 검색할 수 없어요.');
      throw new ServiceUnavailableException();
    }

    const url = `${ADDRESS_SEARCH_URL}?${new URLSearchParams({ query, size: PAGE_SIZE })}`;
    try {
      const response = await fetch(url, {
        headers: { Authorization: `KakaoAK ${key}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      return responseSchema.parse(await response.json()).documents;
    } catch (error) {
      // 키와 검색어는 로그에 남기지 않는다.
      this.logger.warn(`카카오 동네 검색 실패: ${error instanceof Error ? error.name : 'unknown'}`);
      throw new ServiceUnavailableException();
    }
  }
}
