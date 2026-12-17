// ══════════════════════════════════════════════════════════════
// 👤 담당: B — Gemini 이미지 생성 + 이음선 검사 + 본문 배경 파생
// 📍 이 파일: apps/server/src/cat-analyses/gemini-image.client.ts
// 🔨 상태: 스파이크(lib/background.mjs, 03-background.mjs) 기반 구현 완료 (WebP 출력).
// 🔗 협력 및 연결 — cat-analyses.service.ts, gemini-vision.client.ts.
// 📚 근거 — 02 §6.4, 사용자 결정(화면 노출 이미지 WebP 통일).
// ══════════════════════════════════════════════════════════════

import { GoogleGenAI } from '@google/genai';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import sharp from 'sharp';

import type { CatAttribute } from '../cats/dto/post-cats.dto.js';
import type { PlaceType, Season, TimeOfDay } from './cat-metadata.constants.js';
import { GeminiVisionClient } from './gemini-vision.client.js';

export interface BackgroundGenerationInput {
  season: Season;
  placeType: PlaceType;
  timeOfDay: TimeOfDay;
  attribute: CatAttribute;
  style?: 'SCENE' | 'ABSTRACT';
}

export interface GeneratedBackgroundBuffers {
  artBgWebp: Buffer;
  bodyBgWebp: Buffer;
  style: 'SCENE' | 'ABSTRACT';
}

const DEFAULT_IMAGE_MODEL = 'gemini-3.1-flash-image';
const BG_GENERATION_TIMEOUT_MS = 20_000;
const ABSTRACT_RATIO = 0.4;
const SEAM_LIMIT = 4.0;
const BODY_RATIO = 340 / 482;
const BODY_WIDTH = 680;
const BODY_HEIGHT = Math.round(BODY_WIDTH / BODY_RATIO);
const BG_WEBP_QUALITY = 85;

const PALETTE: Record<CatAttribute, string> = {
  SUN: 'warm golden yellow, honey orange and soft peach tones',
  FOREST: 'fresh leaf green, moss green and soft sage tones',
  WATER: 'clear sky blue, aqua and soft silver-blue tones',
  MOON: 'deep indigo, lavender purple and soft silver moonlight tones',
};

const PLACE: Record<PlaceType, string> = {
  ALLEY: 'a narrow cobblestone lane between old storybook cottages with flower boxes',
  PARKING_LOT: 'a quiet village courtyard with an old cart and wooden barrels near a stone wall',
  PARK: 'a small village park with old trees, a winding path and a wrought-iron bench in the distance',
  FLOWERBED: 'a lush cottage garden full of blooming flowers along a garden path',
  ROOFTOP_WALL:
    'a sunny rooftop terrace of a storybook house, with a low stone wall, laundry lines and potted plants',
  WATERSIDE: 'a gentle stream with a small arched stone bridge and reeds',
  STOREFRONT:
    'the front of a tiny storybook shop with a striped canopy and shuttered windows, doors closed',
  STAIRS: 'old mossy stone steps winding up between village houses',
  INDOOR: 'a cozy storybook cottage room with a window seat, soft fabrics and plants',
  OTHER: 'a quiet corner of a storybook village street',
  UNKNOWN: 'a quiet corner of a storybook village street',
};

const SEASON_DESC: Record<Season, string> = {
  SPRING: 'spring, with cherry blossoms and fresh new leaves',
  SUMMER: 'summer, with deep green foliage and bright clear light',
  AUTUMN: 'autumn, with golden and red leaves softly falling',
  WINTER: 'winter, with crisp air, bare branches and a light dusting of snow',
};

const TIME_DESC: Record<TimeOfDay, string> = {
  DAY: 'in soft afternoon sunlight',
  EVENING: 'at golden sunset, with warm glowing light',
  NIGHT:
    'at night under gentle moonlight and warm street lamps; keep the lower center area softly lit, not dark',
  UNKNOWN: 'in soft afternoon sunlight',
};

const SEASON_ACCENT: Record<Season, string> = {
  SPRING: 'a few drifting petal-shaped flecks of light',
  SUMMER: 'bright, sparkling sunlit flecks of light',
  AUTUMN: 'warm drifting leaf-shaped flecks of light',
  WINTER: 'cool, crystalline snowflake-like flecks of light',
};

const ABSTRACT_MOTIFS: Record<CatAttribute, string[]> = {
  SUN: [
    'a radiant burst of light with long rays fanning outward like a sunrise',
    'floating prism shards and crystal facets refracting warm light into soft rainbows',
    'flowing golden ribbons of light weaving gracefully through the air',
    'glowing concentric halos like a stylized sun disc',
    'drops of honey-gold light suspended in the air',
    'a gentle shower of golden sparkles falling diagonally',
  ],
  FOREST: [
    'glowing tendrils of light curling like vines and young shoots',
    'translucent leaves made of light drifting and tumbling in a gentle breeze',
    'countless firefly-like orbs of light floating at different depths',
    'a swirl of soft flower petals made of light',
    'floating dandelion seeds glowing with light',
    'soft rolling waves of green light like wind sweeping over a meadow',
  ],
  WATER: [
    'concentric ripples of light spreading across a luminous surface',
    'luminous bubbles of many sizes rising and catching the light',
    'wide aurora curtains of light rippling like gentle waves',
    'streaks of gentle glowing rain with small splashes of light',
    'flowing water currents of light weaving like silk',
    'large crystal-clear droplets refracting light',
  ],
  MOON: [
    'a soft nebula of glowing clouds dotted with tiny stars',
    'a slowly spiraling galaxy of stardust',
    'floating moonlit crystal shards glimmering with silver light',
    'a scattering of tiny glowing crescent moons and stars',
    'a soft meteor shower streaking gently across the picture',
    'drifting silver mist with faint glowing constellations',
  ],
};

const ABSTRACT_COMPOSITIONS = [
  'everything gently converges toward a soft bright glow in the lower center',
  'the light rises upward from a soft bright glow in the lower center and spreads toward the top',
  'the motion flows diagonally from one upper corner across the picture, passing behind a soft bright glow in the lower center',
];

const ABSTRACT_TEXTURES = [
  'rendered like light seen through frosted glass, with soft refractions',
  'painted in soft watercolor washes with gentle blooms of pigment',
  'with the sheen and soft folds of flowing silk',
  'diffused through a gentle luminous mist',
  'in a layered paper-cut style with soft shadows between the layers',
];

const ABSTRACT_PALETTES: Record<CatAttribute, string[]> = {
  SUN: [
    'pale dawn gold, cream and soft peach',
    'warm sunset coral, apricot and amber',
    'bright lemon yellow, butter and light gold',
  ],
  FOREST: [
    'fresh spring green, mint and soft lime',
    'deep forest green, sage and warm gold accents',
    'meadow green, pale yellow and soft teal',
  ],
  WATER: [
    'clear sky blue, aqua and silver-white',
    'turquoise, teal and seafoam',
    'icy pale blue, lavender-white and silver',
  ],
  MOON: [
    'deep indigo, lavender and silver',
    'twilight violet, rose pink and soft blue',
    'midnight navy, starlight silver and pale gold accents',
  ],
};

function pickRandom<T>(items: readonly T[], rand = Math.random()): T {
  const idx = Math.min(items.length - 1, Math.floor(rand * items.length));
  return items[idx]!;
}

export function buildSceneBackgroundPrompt(input: BackgroundGenerationInput): string {
  return [
    `A dreamy storybook illustration with a gentle fantasy touch: ${PLACE[input.placeType] ?? PLACE.OTHER} in a charming European village, in ${SEASON_DESC[input.season] ?? SEASON_DESC.WINTER}, ${TIME_DESC[input.timeOfDay] ?? TIME_DESC.DAY}.`,
    `It is the background for a collectible cat card, painted as one continuous view seen from eye level.`,
    `Trees, walls, houses and plants extend naturally up to the top edge and out to the sides; the sky may peek through between them.`,
    `The whole scene is softly out of focus, like a shallow depth of field behind a portrait subject: large simple shapes, soft edges, gentle bokeh lights, few small details.`,
    `The ground in the lower center is bright, calm and simple with very little detail, because a real cat photo will be placed there later and should stand out.`,
    `Color palette: ${PALETTE[input.attribute] ?? PALETTE.SUN}. Soft, warm light with a subtle magical glow and a few sparkles.`,
    `Do not include any animals (no cats, dogs or birds), any people or body parts, or any text, letters, numbers, logos, signboards, standing signs, menu boards or posters.`,
  ].join('\n');
}

export function buildAbstractBackgroundPrompt(input: BackgroundGenerationInput): string {
  const attr = ABSTRACT_MOTIFS[input.attribute] ? input.attribute : 'SUN';
  const motif = pickRandom(ABSTRACT_MOTIFS[attr]);
  const texture = pickRandom(ABSTRACT_TEXTURES);
  const palette = pickRandom(ABSTRACT_PALETTES[attr]);
  const composition = pickRandom(ABSTRACT_COMPOSITIONS);

  return [
    `An abstract, magical energy background for a collectible cat card. No scenery, no buildings, no objects — only light and energy.`,
    `Main motif: ${motif}, ${texture}.`,
    `Composition: ${composition}.`,
    `The lower center is a bright, soft, calm glow with very little detail, because a real cat photo will be placed there later and should stand out.`,
    `It fills the entire 4:3 frame edge to edge as one continuous composition.`,
    `Color palette: ${palette}. Seasonal accent: ${SEASON_ACCENT[input.season] ?? SEASON_ACCENT.WINTER}.`,
    input.timeOfDay === 'NIGHT'
      ? `Slightly deeper, darker base tones with glowing star-like points, while the lower center stays softly lit.`
      : `Light, airy base tones.`,
    `Style: soft focus, gentle bokeh, subtle shimmer, dreamy and premium.`,
    `Do not include any animals, people or body parts, or any text, letters, numbers, logos or symbols.`,
  ].join('\n');
}

/** 이음선 · 레터박스 코드 검사 (SEAM_LIMIT 4.0 이상이면 프레임 오류) */
export async function detectFrameArtifact(
  buf: Buffer,
): Promise<{ seamRatio: number; flagged: boolean }> {
  const { data, info } = await sharp(buf)
    .greyscale()
    .resize({ width: 600 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const rowDiff = new Float64Array(H);

  for (let y = 1; y < H; y++) {
    let diffSum = 0;
    for (let x = 1; x < W; x++) {
      const idx = y * W + x;
      diffSum += Math.abs((data[idx] ?? 0) - (data[idx - W] ?? 0));
    }
    rowDiff[y] = diffSum / W;
  }

  let maxSeam = 0;
  const startY = Math.max(4, Math.round(H * 0.05));
  const endY = Math.min(H - 4, Math.floor(H * 0.95));

  for (let y = startY; y < endY; y++) {
    const around =
      ((rowDiff[y - 3] ?? 0) +
        (rowDiff[y - 2] ?? 0) +
        (rowDiff[y + 2] ?? 0) +
        (rowDiff[y + 3] ?? 0)) /
        4 +
      0.5;
    const ratio = (rowDiff[y] ?? 0) / around;
    if (ratio > maxSeam) {
      maxSeam = ratio;
    }
  }

  const seamRatio = +maxSeam.toFixed(2);
  return { seamRatio, flagged: seamRatio >= SEAM_LIMIT };
}

/**
 * 본문 배경 파생 (02 §6.4):
 * 전체 그림을 세로 틀(680×964)에 눌러 담은 뒤 흐림 18 · 채도 1.1배 · 흰색 20% 덧씌움 → WebP 저장.
 */
export async function deriveBodyBackgroundWebp(artBuffer: Buffer): Promise<Buffer> {
  const base = await sharp(artBuffer)
    .resize(BODY_WIDTH, BODY_HEIGHT, { fit: 'fill' })
    .blur(18)
    .modulate({ saturation: 1.1 })
    .toBuffer();

  const veil = Buffer.from(
    `<svg width="${BODY_WIDTH}" height="${BODY_HEIGHT}"><rect width="100%" height="100%" fill="#ffffff" fill-opacity="0.2"/></svg>`,
  );

  return sharp(base)
    .composite([{ input: veil }])
    .webp({ quality: BG_WEBP_QUALITY })
    .toBuffer();
}

/** ④ Gemini 이미지 생성(1K · 4:3, 20초 제한) + 검사 + 본문용 배경 파생 */
@Injectable()
export class GeminiImageClient {
  private client: GoogleGenAI | null = null;

  constructor(private readonly visionClient: GeminiVisionClient) {}

  private getClient(): GoogleGenAI {
    if (!this.client) {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        throw new InternalServerErrorException(
          'GEMINI_API_KEY environment variable is not configured',
        );
      }
      this.client = new GoogleGenAI({ apiKey });
    }
    return this.client;
  }

  async generateBackgrounds(
    input: BackgroundGenerationInput,
  ): Promise<GeneratedBackgroundBuffers | null> {
    const style = input.style ?? (Math.random() < ABSTRACT_RATIO ? 'ABSTRACT' : 'SCENE');
    const prompt =
      style === 'ABSTRACT'
        ? buildAbstractBackgroundPrompt(input)
        : buildSceneBackgroundPrompt(input);

    const model = process.env.IMAGE_MODEL?.trim() || DEFAULT_IMAGE_MODEL;

    try {
      const ai = this.getClient();
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: '4:3', imageSize: '1K' },
          httpOptions: { timeout: BG_GENERATION_TIMEOUT_MS },
        },
      });

      const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!part?.inlineData?.data) {
        return null;
      }

      const rawBuf = Buffer.from(part.inlineData.data, 'base64');
      const mimeType = part.inlineData.mimeType || 'image/png';

      const frameCheck = await detectFrameArtifact(rawBuf);
      if (frameCheck.flagged) {
        return null;
      }

      const safety = await this.visionClient.checkBackgroundSafety(rawBuf, mimeType);
      if (safety.has_animal || safety.has_person || safety.has_text || safety.has_frame_artifact) {
        return null;
      }

      const [artBgWebp, bodyBgWebp] = await Promise.all([
        sharp(rawBuf).webp({ quality: BG_WEBP_QUALITY }).toBuffer(),
        deriveBodyBackgroundWebp(rawBuf),
      ]);

      return { artBgWebp, bodyBgWebp, style };
    } catch {
      // 배경 생성은 20초 초과 또는 실패 시 NULL(속성 그라데이션)로 계속 진행
      return null;
    }
  }
}
