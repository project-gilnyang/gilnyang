// ══════════════════════════════════════════════════════════════
// 👤 담당: B — Bria v2 배경 제거 클라이언트
// 📍 이 파일: apps/server/src/cat-analyses/bria-background.client.ts
// 🔨 상태: 스파이크(04-cutout.mjs) 기반 구현 완료 (1.5초 폴링 · 재시도 포함).
// 🔗 협력 및 연결 — cat-analyses.service.ts, cat-analysis-pipeline.adapters.ts.
// 📚 근거 — 02 §6.4, apps/server/.env.example.
// ══════════════════════════════════════════════════════════════

import { Injectable, InternalServerErrorException } from '@nestjs/common';

const DEFAULT_BRIA_BASE_URL = 'https://engine.prod.bria-api.com/v2/image/edit';
const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 50_000;
const HTTP_TIMEOUT_MS = 30_000;
const MAX_HTTP_TRIES = 3;

interface BriaSubmitResponse {
  request_id?: string;
  status_url?: string;
  result?: { image_url?: string };
  error?: { message?: string; details?: string };
}

interface BriaStatusResponse {
  status?: string;
  result?: { image_url?: string };
  error?: { code?: string; message?: string };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** ② Bria 기본 배경 제거 (프롬프트 지정 없음) */
@Injectable()
export class BriaBackgroundClient {
  async removeBackground(imageJpg: Buffer): Promise<Buffer> {
    const token = process.env.BRIA_API_TOKEN?.trim();
    if (!token) {
      throw new InternalServerErrorException(
        'BRIA_API_TOKEN environment variable is not configured',
      );
    }

    const baseUrl = (process.env.BRIA_BASE_URL?.trim() || DEFAULT_BRIA_BASE_URL).replace(
      /\/+$/,
      '',
    );

    const subRes = await this.fetchWithRetry(
      `${baseUrl}/remove_background`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ image: imageJpg.toString('base64'), sync: false }),
      },
      token,
    );

    const subJson = (await subRes.json().catch(() => ({}))) as BriaSubmitResponse;
    if (!subRes.ok) {
      throw new InternalServerErrorException(
        `Bria submit failed (${subRes.status}): ${subJson.error?.message ?? ''}`,
      );
    }

    let imageUrl = subJson.result?.image_url;
    if (!imageUrl) {
      if (!subJson.status_url) {
        throw new InternalServerErrorException('Bria response missing status_url');
      }
      imageUrl = await this.pollUntilCompleted(subJson.status_url, token);
    }

    const dlRes = await fetch(imageUrl, { signal: AbortSignal.timeout(HTTP_TIMEOUT_MS) });
    if (!dlRes.ok) {
      throw new InternalServerErrorException(`Bria result download failed (${dlRes.status})`);
    }
    return Buffer.from(await dlRes.arrayBuffer());
  }

  private async pollUntilCompleted(statusUrl: string, token: string): Promise<string> {
    const startedAt = Date.now();
    while (true) {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        throw new InternalServerErrorException('Bria background removal polling timed out');
      }
      await sleep(POLL_INTERVAL_MS);

      const stRes = await this.fetchWithRetry(statusUrl, { method: 'GET' }, token);
      if (stRes.status === 404) {
        throw new InternalServerErrorException('Bria status returned 404');
      }
      const stJson = (await stRes.json().catch(() => ({}))) as BriaStatusResponse;
      if (stJson.status === 'COMPLETED' && stJson.result?.image_url) {
        return stJson.result.image_url;
      }
      if (stJson.status === 'ERROR' || stJson.status === 'UNKNOWN') {
        throw new InternalServerErrorException(
          `Bria failed (${stJson.status}): ${stJson.error?.message ?? ''}`,
        );
      }
    }
  }

  private async fetchWithRetry(url: string, init: RequestInit, token: string): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(url, {
          ...init,
          headers: { api_token: token, ...(init.headers ?? {}) },
          signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
        });
        const retryable = res.status === 429 || res.status >= 500;
        if (!retryable || attempt >= MAX_HTTP_TRIES) {
          return res;
        }
        const retryAfterS = Number(res.headers.get('retry-after'));
        const waitMs =
          Number.isFinite(retryAfterS) && retryAfterS > 0
            ? Math.min(retryAfterS * 1000, 15_000)
            : 1500 * attempt;
        await sleep(waitMs);
      } catch (err) {
        if (attempt >= MAX_HTTP_TRIES) {
          throw err;
        }
        await sleep(1500 * attempt);
      }
    }
  }
}
