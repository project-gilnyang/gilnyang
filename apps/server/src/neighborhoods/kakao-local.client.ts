// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 카카오 로컬 API 호출
// 📍 이 파일: apps/server/src/neighborhoods/kakao-local.client.ts
// 🔨 상태: 구현(2026-12-23) · 좌표→주소 변환 추가(2026-12-28)
// 🔗 협력 및 연결 — neighborhood-search.service.ts, feeding-spots/spot-create.service.ts가 사용. 키는 KAKAO_REST_API_KEY(브라우저 노출 금지).
// 📚 근거 — 03 §6.5 · §6.12
// ══════════════════════════════════════════════════════════════

import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';

import type { Env } from '../config/env.validation.js';

const ADDRESS_SEARCH_URL = 'https://dapi.kakao.com/v2/local/search/address.json';
const COORD_TO_ADDRESS_URL = 'https://dapi.kakao.com/v2/local/geo/coord2address.json';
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

const coordResponseSchema = z.object({
  documents: z.array(
    z.object({
      address: z
        .object({
          address_name: z.string(),
          region_2depth_name: z.string(),
          region_3depth_name: z.string(),
        })
        .nullish(),
    }),
  ),
});

/** 좌표의 지번 주소 */
export type KakaoJibunAddress = NonNullable<
  z.infer<typeof coordResponseSchema>['documents'][number]['address']
>;

@Injectable()
export class KakaoLocalClient {
  private readonly logger = new Logger(KakaoLocalClient.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async searchAddress(query: string): Promise<KakaoAddressDocument[]> {
    const url = `${ADDRESS_SEARCH_URL}?${new URLSearchParams({ query, size: PAGE_SIZE })}`;
    return (await this.request(url, responseSchema, '동네 검색')).documents;
  }

  /** 좌표를 지번 주소로 바꾼다. 주소가 없는 곳(바다 등)이면 null. */
  async coordToAddress(lat: number, lng: number): Promise<KakaoJibunAddress | null> {
    const url = `${COORD_TO_ADDRESS_URL}?${new URLSearchParams({ x: String(lng), y: String(lat) })}`;
    const { documents } = await this.request(url, coordResponseSchema, '주소 변환');
    return documents[0]?.address ?? null;
  }

  private async request<T>(url: string, schema: z.ZodType<T>, task: string): Promise<T> {
    const key = this.config.get('KAKAO_REST_API_KEY', { infer: true });
    if (!key) {
      this.logger.warn(`KAKAO_REST_API_KEY가 없어 카카오 ${task}을 할 수 없어요.`);
      throw new ServiceUnavailableException();
    }

    try {
      const response = await fetch(url, {
        headers: { Authorization: `KakaoAK ${key}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      return schema.parse(await response.json());
    } catch (error) {
      // 키와 검색어 · 좌표는 로그에 남기지 않는다.
      const reason = error instanceof Error ? error.name : 'unknown';
      this.logger.warn(`카카오 ${task} 실패: ${reason}`);
      throw new ServiceUnavailableException();
    }
  }
}
