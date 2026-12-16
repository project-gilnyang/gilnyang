// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CutoutNormalizer 단위 테스트
// 📍 이 파일: apps/server/src/cat-analyses/cutout-normalizer.service.test.ts
// 🔨 상태: node:test 기반 단위 테스트 (조각 제거 · 크롭 · 흰 테두리 · 1026px · NO_SUBJECT).
// ══════════════════════════════════════════════════════════════

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import sharp from 'sharp';

import { CutoutNormalizer, NoSubjectError } from './cutout-normalizer.service.js';

describe('CutoutNormalizer', () => {
  it('떨어진 작은 조각을 제거하고 고양이 영역만 크롭·흰 테두리·WebP로 변환한다', async () => {
    const normalizer = new CutoutNormalizer();
    const W = 400;
    const H = 400;
    const raw = Buffer.alloc(W * H * 4, 0);

    // 1. 메인 고양이 덩어리 (100x100 주황색 사각형: x=200..299, y=200..299)
    for (let y = 200; y < 300; y++) {
      for (let x = 200; x < 300; x++) {
        const idx = (y * W + x) * 4;
        raw[idx] = 255;
        raw[idx + 1] = 140;
        raw[idx + 2] = 0;
        raw[idx + 3] = 255;
      }
    }

    // 2. 떨어진 작은 노이즈 조각 (10x10 = 100px < 10000 * 5% = 500px, x=20..29, y=20..29)
    for (let y = 20; y < 30; y++) {
      for (let x = 20; x < 30; x++) {
        const idx = (y * W + x) * 4;
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 255;
        raw[idx + 3] = 255;
      }
    }

    const inputPng = await sharp(raw, { raw: { width: W, height: H, channels: 4 } })
      .png()
      .toBuffer();

    const outputWebp = await normalizer.normalizeCutout(inputPng);
    const meta = await sharp(outputWebp).metadata();

    assert.equal(meta.format, 'webp');
    assert.equal(meta.hasAlpha, true);
    // 100x100 + 양쪽 2px 흰 테두리 = 104x104 (작은 조각이 남아있었다면 ~280px 이상이었을 것)
    assert.equal(meta.width, 104);
    assert.equal(meta.height, 104);

    // 테두리 영역(x=0, y=52)은 흰색 불투명, 코너(x=0, y=0)는 투명인지 확인
    const { data: outRaw } = await sharp(outputWebp).ensureAlpha().raw().toBuffer({
      resolveWithObject: true,
    });
    const borderPixel = (52 * 104 + 0) * 4;
    assert.equal(outRaw[borderPixel], 255);
    assert.equal(outRaw[borderPixel + 1], 255);
    assert.equal(outRaw[borderPixel + 2], 255);
    assert.equal(outRaw[borderPixel + 3], 255);

    const cornerPixel = 0;
    // 코너(0,0)는 테두리 중심에서 거리 √8 ≈ 2.83px로 둥근 안티앨리어싱 영역(불투명 255 아님)
    assert.ok((outRaw[cornerPixel + 3] ?? 255) < 64);
  });

  it('원본이 매우 클 때 테두리를 포함한 긴 변이 1026px 이하가 되도록 축소한다', async () => {
    const normalizer = new CutoutNormalizer();
    const W = 2000;
    const H = 1000;
    const raw = Buffer.alloc(W * H * 4, 0);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        raw[idx] = 120;
        raw[idx + 1] = 80;
        raw[idx + 2] = 40;
        raw[idx + 3] = 255;
      }
    }

    const inputPng = await sharp(raw, { raw: { width: W, height: H, channels: 4 } })
      .png()
      .toBuffer();

    const outputWebp = await normalizer.normalizeCutout(inputPng);
    const meta = await sharp(outputWebp).metadata();

    assert.equal(meta.format, 'webp');
    assert.ok((meta.width ?? 0) <= 1026);
    assert.ok((meta.height ?? 0) <= 1026);
  });

  it('완전히 투명한 이미지면 NO_SUBJECT 오류를 던진다', async () => {
    const normalizer = new CutoutNormalizer();
    const emptyPng = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .png()
      .toBuffer();

    await assert.rejects(() => normalizer.normalizeCutout(emptyPng), NoSubjectError);
  });
});
