// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 누끼 후처리 (`normalizeCutout`)
// 📍 이 파일: apps/server/src/cat-analyses/cutout-normalizer.service.ts
// 🔨 상태: 구현 완료 — 8방향 조각 제거 · 크롭 · 흰 스티커 테두리(1%, 2026-12-18에 2%에서 줄임) · 1026px WebP.
// 🔗 협력 및 연결 — cat-analyses.service.ts, cat-analysis-pipeline.adapters.ts.
// 📚 근거 — 02 §6.5.
// ══════════════════════════════════════════════════════════════

import { BadRequestException, Injectable } from '@nestjs/common';
import sharp from 'sharp';

const COMPONENT_ALPHA_THRESHOLD = 64;
const CROP_ALPHA_THRESHOLD = 16;
const STICKER_ALPHA_THRESHOLD = 128;
const MIN_COMPONENT_RATIO = 0.05;
const HALO_ERASE_RADIUS_PX = 3;
const MAX_OUTPUT_LONG_EDGE_PX = 1026;
const BORDER_RATIO = 0.01;
const CUTOUT_WEBP_QUALITY = 90;

const NEIGHBOR_DX = [-1, 0, 1, -1, 1, -1, 0, 1] as const;
const NEIGHBOR_DY = [-1, -1, -1, 0, 0, 1, 1, 1] as const;

export class NoSubjectError extends BadRequestException {
  constructor() {
    super({ code: 'NO_SUBJECT', message: '사진에서 고양이를 찾지 못했어요.' });
  }
}

@Injectable()
export class CutoutNormalizer {
  /**
   * 배경 제거된 투명 PNG 버퍼를 정규화된 누끼 WebP로 변환한다 (02 §6.5).
   * 1) 떨어진 조각 지우기 (알파 64+ 8방향 연결 요소, 최대 덩어리의 5% 미만 제거 + 3px 잔상 제거)
   * 2) 알파 16+ 영역 크롭
   * 3) 흰 테두리(긴 변 1%) 포함 긴 변 1026px 이하 축소
   * 4) 거리 변환으로 흰 스티커 테두리 합성
   * 5) 투명 유지 WebP(quality 90) 저장
   */
  async normalizeCutout(transparentPng: Buffer): Promise<Buffer> {
    const { data, info } = await sharp(transparentPng)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { width, height } = info;
    const rgba = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);

    this.removeDetachedFragments(rgba, width, height);

    const bounds = this.findAlphaBounds(rgba, width, height, CROP_ALPHA_THRESHOLD);
    if (!bounds) {
      throw new NoSubjectError();
    }

    const croppedW = bounds.maxX - bounds.minX + 1;
    const croppedH = bounds.maxY - bounds.minY + 1;
    const croppedPng = await sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), {
      raw: { width, height, channels: 4 },
    })
      .extract({ left: bounds.minX, top: bounds.minY, width: croppedW, height: croppedH })
      .png()
      .toBuffer();

    const resized = await this.resizeWithinLimit(croppedPng, croppedW, croppedH);
    const borderPx = Math.max(
      1,
      Math.round(Math.max(resized.width, resized.height) * BORDER_RATIO),
    );

    const withBorder = this.applyWhiteStickerBorder(
      resized.data,
      resized.width,
      resized.height,
      borderPx,
    );

    return sharp(Buffer.from(withBorder.buffer, withBorder.byteOffset, withBorder.byteLength), {
      raw: {
        width: resized.width + borderPx * 2,
        height: resized.height + borderPx * 2,
        channels: 4,
      },
    })
      .webp({ quality: CUTOUT_WEBP_QUALITY, alphaQuality: 100, effort: 4 })
      .toBuffer();
  }

  private removeDetachedFragments(rgba: Uint8ClampedArray, width: number, height: number): void {
    const totalPixels = width * height;
    const labels = new Int32Array(totalPixels);
    const componentSizes: number[] = [0]; // 1-based component IDs
    const queue = new Int32Array(totalPixels);

    let currentLabel = 0;
    let maxSize = 0;

    for (let start = 0; start < totalPixels; start++) {
      if (labels[start] !== 0 || (rgba[start * 4 + 3] ?? 0) < COMPONENT_ALPHA_THRESHOLD) {
        continue;
      }

      currentLabel++;
      let size = 0;
      let head = 0;
      let tail = 0;
      queue[tail++] = start;
      labels[start] = currentLabel;

      while (head < tail) {
        const idx = queue[head++]!;
        size++;
        const x = idx % width;
        const y = (idx - x) / width;

        for (let d = 0; d < 8; d++) {
          const nx = x + NEIGHBOR_DX[d]!;
          const ny = y + NEIGHBOR_DY[d]!;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;

          const nIdx = ny * width + nx;
          if (labels[nIdx] !== 0 || (rgba[nIdx * 4 + 3] ?? 0) < COMPONENT_ALPHA_THRESHOLD) {
            continue;
          }
          labels[nIdx] = currentLabel;
          queue[tail++] = nIdx;
        }
      }

      componentSizes.push(size);
      if (size > maxSize) {
        maxSize = size;
      }
    }

    if (currentLabel === 0) {
      throw new NoSubjectError();
    }

    const minKeepSize = maxSize * MIN_COMPONENT_RATIO;
    const keepLabel = new Uint8Array(currentLabel + 1);
    for (let id = 1; id <= currentLabel; id++) {
      if ((componentSizes[id] ?? 0) >= minKeepSize) {
        keepLabel[id] = 1;
      }
    }

    // 제거할 조각과 주변 3px 반경의 반투명 잔상을 지운다(유지할 덩어리는 보호).
    for (let idx = 0; idx < totalPixels; idx++) {
      const label = labels[idx] ?? 0;
      if (label === 0 || keepLabel[label] === 1) continue;

      const cx = idx % width;
      const cy = (idx - cx) / width;
      const minY = Math.max(0, cy - HALO_ERASE_RADIUS_PX);
      const maxY = Math.min(height - 1, cy + HALO_ERASE_RADIUS_PX);
      const minX = Math.max(0, cx - HALO_ERASE_RADIUS_PX);
      const maxX = Math.min(width - 1, cx + HALO_ERASE_RADIUS_PX);

      for (let py = minY; py <= maxY; py++) {
        for (let px = minX; px <= maxX; px++) {
          const pIdx = py * width + px;
          const pLabel = labels[pIdx] ?? 0;
          if (pLabel !== 0 && keepLabel[pLabel] === 1) continue;
          rgba[pIdx * 4 + 3] = 0;
        }
      }
    }
  }

  private findAlphaBounds(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    threshold: number,
  ): { minX: number; minY: number; maxX: number; maxY: number } | null {
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if ((rgba[(y * width + x) * 4 + 3] ?? 0) >= threshold) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    return maxX >= minX && maxY >= minY ? { minX, minY, maxX, maxY } : null;
  }

  private async resizeWithinLimit(
    croppedPng: Buffer,
    width: number,
    height: number,
  ): Promise<{ data: Uint8ClampedArray; width: number; height: number }> {
    const longEdge = Math.max(width, height);
    const maxCatLongEdge = Math.floor(MAX_OUTPUT_LONG_EDGE_PX / (1 + 2 * BORDER_RATIO));

    const pipeline =
      longEdge > maxCatLongEdge
        ? sharp(croppedPng).resize({
            width: maxCatLongEdge,
            height: maxCatLongEdge,
            fit: 'inside',
            withoutEnlargement: true,
          })
        : sharp(croppedPng);

    const { data, info } = await pipeline.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return {
      data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
      width: info.width,
      height: info.height,
    };
  }

  private applyWhiteStickerBorder(
    src: Uint8ClampedArray,
    srcW: number,
    srcH: number,
    borderPx: number,
  ): Uint8ClampedArray {
    const outW = srcW + borderPx * 2;
    const outH = srcH + borderPx * 2;
    const out = new Uint8ClampedArray(outW * outH * 4);

    // 1. 패딩된 캔버스에 원본 복사 & 고양이 마스크(알파 128+) 기준 유클리드 거리 계산
    const dist = this.computeEuclideanDistance(src, srcW, srcH, outW, outH, borderPx);

    // 2. 거리 <= borderPx 영역에 흰 스티커 테두리를 깔고, 그 위에 원본 고양이를 합성
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const outIdx = (y * outW + x) * 4;
        const d = dist[y * outW + x]!;

        let bgAlpha = 0;
        if (d <= borderPx) {
          bgAlpha = 255;
        } else if (d < borderPx + 1) {
          bgAlpha = Math.round((borderPx + 1 - d) * 255);
        }

        const sx = x - borderPx;
        const sy = y - borderPx;
        if (sx >= 0 && sx < srcW && sy >= 0 && sy < srcH) {
          const srcIdx = (sy * srcW + sx) * 4;
          const fgA = (src[srcIdx + 3] ?? 0) / 255;
          const bgA = bgAlpha / 255;
          const combinedA = fgA + bgA * (1 - fgA);

          if (combinedA > 0) {
            const fgR = src[srcIdx] ?? 0;
            const fgG = src[srcIdx + 1] ?? 0;
            const fgB = src[srcIdx + 2] ?? 0;

            out[outIdx] = Math.round((fgR * fgA + 255 * bgA * (1 - fgA)) / combinedA);
            out[outIdx + 1] = Math.round((fgG * fgA + 255 * bgA * (1 - fgA)) / combinedA);
            out[outIdx + 2] = Math.round((fgB * fgA + 255 * bgA * (1 - fgA)) / combinedA);
            out[outIdx + 3] = Math.round(combinedA * 255);
          }
        } else if (bgAlpha > 0) {
          out[outIdx] = 255;
          out[outIdx + 1] = 255;
          out[outIdx + 2] = 255;
          out[outIdx + 3] = bgAlpha;
        }
      }
    }

    return out;
  }

  /**
   * 2-pass Felzenszwalb-Huttenlocher 1D squared Euclidean distance transform (O(W*H)).
   */
  private computeEuclideanDistance(
    src: Uint8ClampedArray,
    srcW: number,
    srcH: number,
    outW: number,
    outH: number,
    borderPx: number,
  ): Float64Array {
    const INF = 1e12;
    const grid = new Float64Array(outW * outH).fill(INF);

    for (let y = 0; y < srcH; y++) {
      for (let x = 0; x < srcW; x++) {
        if ((src[(y * srcW + x) * 4 + 3] ?? 0) >= STICKER_ALPHA_THRESHOLD) {
          grid[(y + borderPx) * outW + (x + borderPx)] = 0;
        }
      }
    }

    const maxDim = Math.max(outW, outH);
    const f = new Float64Array(maxDim);
    const v = new Int32Array(maxDim);
    const z = new Float64Array(maxDim + 1);
    const dOut = new Float64Array(maxDim);

    const transform1D = (length: number) => {
      let k = 0;
      v[0] = 0;
      z[0] = -INF;
      z[1] = INF;

      for (let q = 1; q < length; q++) {
        let s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
        while (s <= z[k]!) {
          k--;
          s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
        }
        k++;
        v[k] = q;
        z[k] = s;
        z[k + 1] = INF;
      }

      k = 0;
      for (let q = 0; q < length; q++) {
        while (z[k + 1]! < q) k++;
        const dx = q - v[k]!;
        dOut[q] = dx * dx + f[v[k]!]!;
      }
    };

    // Pass 1: columns
    for (let x = 0; x < outW; x++) {
      for (let y = 0; y < outH; y++) {
        f[y] = grid[y * outW + x]!;
      }
      transform1D(outH);
      for (let y = 0; y < outH; y++) {
        grid[y * outW + x] = dOut[y]!;
      }
    }

    // Pass 2: rows
    for (let y = 0; y < outH; y++) {
      const rowOffset = y * outW;
      for (let x = 0; x < outW; x++) {
        f[x] = grid[rowOffset + x]!;
      }
      transform1D(outW);
      for (let x = 0; x < outW; x++) {
        grid[rowOffset + x] = Math.sqrt(dOut[x]!);
      }
    }

    return grid;
  }
}
