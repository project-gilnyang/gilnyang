// ══════════════════════════════════════════════════════════════
// 👤 담당: B — AI 파이프라인 어댑터 단위 테스트
// 📍 이 파일: apps/server/src/cat-analyses/ai-pipeline.adapters.test.ts
// 🔨 상태: Vitest 기반 단위 테스트 (모색·계절·판정·이음선·본문배경·Bria 폴링).
// ══════════════════════════════════════════════════════════════

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { BriaBackgroundClient } from './bria-background.client.js';
import { COAT_CODES, resolveCoatAttribute, resolveSeason } from './cat-metadata.constants.js';
import { deriveBodyBackgroundWebp, detectFrameArtifact } from './gemini-image.client.js';
import {
  decideVisionPass,
  rejectReasonOf,
  type VisionAnalysisRaw,
} from './gemini-vision.client.js';

describe('cat-metadata.constants', () => {
  it('모색 13종이 모두 유효한 속성으로 매핑된다', () => {
    expect(COAT_CODES).toHaveLength(13);
    expect(resolveCoatAttribute('CHEESE')).toBe('SUN');
    expect(resolveCoatAttribute('MACKEREL')).toBe('FOREST');
    expect(resolveCoatAttribute('COW')).toBe('WATER');
    expect(resolveCoatAttribute('TUXEDO')).toBe('MOON');
    expect(resolveCoatAttribute('UNKNOWN')).toBeNull();
  });

  it('계절을 AI → 촬영 월 → 등록 월(KST) 순서로 결정한다', () => {
    expect(
      resolveSeason({ aiSeason: 'AUTUMN', takenMonth: 4, registeredAt: new Date('2026-01-01') }),
    ).toBe('AUTUMN');
    expect(
      resolveSeason({ aiSeason: 'UNKNOWN', takenMonth: 4, registeredAt: new Date('2026-01-01') }),
    ).toBe('SPRING');
    // 2026-02-28T16:00:00Z = 2026-03-01T01:00:00+09:00 (KST 3월 → SPRING)
    expect(
      resolveSeason({
        aiSeason: 'UNKNOWN',
        takenMonth: null,
        registeredAt: new Date('2026-02-28T16:00:00Z'),
      }),
    ).toBe('SPRING');
  });
});

describe('GeminiVisionClient 판정 규칙', () => {
  const baseRaw: VisionAnalysisRaw = {
    cat_count: 1,
    person_visible: false,
    is_clear: true,
    clarity_issue: 'NONE',
    reason: '고양이 한 마리가 또렷함',
    coat_code: 'CHEESE',
    coat_confidence: 0.9,
    ear_tip: 'NONE',
    season: 'SPRING',
    time_of_day: 'DAY',
    place_type: 'ALLEY',
    name: '치즈',
    greeting: '햇살 아래 졸고 있어',
  };

  it('고양이 1마리 · 선명 · 사람 미노출일 때만 통과한다', () => {
    expect(decideVisionPass(baseRaw)).toBe(true);
    expect(rejectReasonOf(baseRaw)).toBe('NONE');

    const withPerson = { ...baseRaw, person_visible: true };
    expect(decideVisionPass(withPerson)).toBe(false);
    expect(rejectReasonOf(withPerson)).toBe('PERSON_VISIBLE');

    const multiCat = { ...baseRaw, cat_count: 2, is_clear: false, clarity_issue: 'MULTIPLE' };
    expect(decideVisionPass(multiCat)).toBe(false);
    expect(rejectReasonOf(multiCat)).toBe('MULTIPLE');
  });
});

describe('GeminiImageClient 후처리 & 이음선 검사', () => {
  it('급격한 가로 경계선(레터박스/이음선)을 탐지한다', async () => {
    const W = 400;
    const H = 300;
    const raw = Buffer.alloc(W * H * 3);
    for (let y = 0; y < H; y++) {
      const val = y < 150 ? 240 : 20;
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 3;
        raw[idx] = val;
        raw[idx + 1] = val;
        raw[idx + 2] = val;
      }
    }
    const splitImg = await sharp(raw, { raw: { width: W, height: H, channels: 3 } })
      .png()
      .toBuffer();

    const check = await detectFrameArtifact(splitImg);
    expect(check.flagged).toBe(true);
    expect(check.seamRatio).toBeGreaterThanOrEqual(4.0);
  });

  it('원본 배경에서 680x964 본문 배경(WebP)을 파생한다', async () => {
    const art = await sharp({
      create: { width: 1024, height: 768, channels: 3, background: { r: 255, g: 180, b: 90 } },
    })
      .png()
      .toBuffer();

    const bodyWebp = await deriveBodyBackgroundWebp(art);
    const meta = await sharp(bodyWebp).metadata();

    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(680);
    expect(meta.height).toBe(964);
  });
});

describe('BriaBackgroundClient', () => {
  it('제출 후 status_url 폴링을 거쳐 투명 PNG 버퍼를 내려받는다', async () => {
    const prevToken = process.env.BRIA_API_TOKEN;
    const prevFetch = globalThis.fetch;
    process.env.BRIA_API_TOKEN = 'test-bria-token';

    const fakePng = Buffer.from('fake-png-bytes');
    let pollCount = 0;

    globalThis.fetch = (async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/remove_background')) {
        return new Response(
          JSON.stringify({
            request_id: 'req-1',
            status_url: 'https://bria.mock.local/status/req-1',
          }),
          { status: 202, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url === 'https://bria.mock.local/status/req-1') {
        pollCount++;
        const payload =
          pollCount === 1
            ? { status: 'IN_PROGRESS' }
            : {
                status: 'COMPLETED',
                result: { image_url: 'https://bria.mock.local/result/req-1.png' },
              };
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url === 'https://bria.mock.local/result/req-1.png') {
        return new Response(fakePng, { status: 200 });
      }
      return new Response('Not Found', { status: 404 });
    }) as typeof fetch;

    try {
      const client = new BriaBackgroundClient();
      const out = await client.removeBackground(Buffer.from('jpg-bytes'));
      expect(out.toString()).toBe('fake-png-bytes');
      expect(pollCount).toBe(2);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevToken === undefined) {
        delete process.env.BRIA_API_TOKEN;
      } else {
        process.env.BRIA_API_TOKEN = prevToken;
      }
    }
  });
});
