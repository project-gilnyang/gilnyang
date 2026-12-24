// ══════════════════════════════════════════════════════════════
// 👤 담당: B — Gemini Vision 클라이언트 (고양이 인식 + 초안 + 배경 금지 검사)
// 📍 이 파일: apps/server/src/cat-analyses/gemini-vision.client.ts
// 🔨 상태: 스파이크(lib/gemini.mjs) 기반 구현 완료 (12초 타임아웃 + 1회 재시도).
// 🔗 협력 및 연결 — cat-analyses.service.ts, gemini-image.client.ts.
// 📚 근거 — 02 §6.4, apps/server/.env.example.
// ══════════════════════════════════════════════════════════════

import { limitGraphemeInput, TEXT_LENGTH } from '@gilnyang/shared';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { Injectable, InternalServerErrorException } from '@nestjs/common';

import {
  COATS,
  COAT_CODES,
  type PlaceType,
  type Season,
  type TimeOfDay,
} from './cat-metadata.constants.js';

export interface VisionAnalysisRaw {
  cat_count: number;
  person_visible: boolean;
  is_clear: boolean;
  clarity_issue: string;
  reason: string;
  coat_code: string;
  coat_confidence: number;
  ear_tip: 'NONE' | 'CLIPPED' | 'UNKNOWN';
  season: Season | 'UNKNOWN';
  time_of_day: TimeOfDay;
  place_type: PlaceType;
  name: string;
  greeting: string;
}

export interface VisionRecognitionResult {
  passed: boolean;
  rejectReason: string;
  catCount: number;
  isBlurry: boolean;
  hasHuman: boolean;
  suggestedName: string | null;
  suggestedCoatCode: string | null;
  suggestedEarCut: 'YES' | 'NONE' | 'UNKNOWN';
  suggestedNote: string | null;
  season: Season | null;
  timeOfDay: TimeOfDay;
  placeType: PlaceType;
}

export interface BackgroundSafetyCheckResult {
  has_animal: boolean;
  has_person: boolean;
  has_text: boolean;
  has_frame_artifact: boolean;
  note: string;
}

const DEFAULT_VISION_MODEL = 'gemini-3.1-flash-lite';
const VISION_TIMEOUT_MS = 12_000;
const VISION_MAX_RETRIES = 1;

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    cat_count: { type: 'integer', minimum: 0 },
    person_visible: { type: 'boolean' },
    is_clear: { type: 'boolean' },
    clarity_issue: {
      type: 'string',
      enum: [
        'NONE',
        'NO_CAT',
        'MULTIPLE',
        'BLURRY',
        'TOO_DARK',
        'PARTIAL',
        'TOO_SMALL',
        'OCCLUDED',
        'NOT_REAL_CAT',
      ],
    },
    reason: { type: 'string' },
    coat_code: { type: 'string', enum: [...COAT_CODES, 'UNKNOWN'] },
    coat_confidence: { type: 'number', minimum: 0, maximum: 1 },
    ear_tip: { type: 'string', enum: ['NONE', 'CLIPPED', 'UNKNOWN'] },
    season: { type: 'string', enum: ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER', 'UNKNOWN'] },
    time_of_day: { type: 'string', enum: ['DAY', 'EVENING', 'NIGHT', 'UNKNOWN'] },
    place_type: {
      type: 'string',
      enum: [
        'ALLEY',
        'PARKING_LOT',
        'PARK',
        'FLOWERBED',
        'ROOFTOP_WALL',
        'WATERSIDE',
        'STOREFRONT',
        'STAIRS',
        'INDOOR',
        'OTHER',
        'UNKNOWN',
      ],
    },
    name: { type: 'string' },
    greeting: { type: 'string' },
  },
  required: [
    'cat_count',
    'person_visible',
    'is_clear',
    'clarity_issue',
    'reason',
    'coat_code',
    'coat_confidence',
    'ear_tip',
    'season',
    'time_of_day',
    'place_type',
    'name',
    'greeting',
  ],
};

const COAT_TABLE = COATS.map((c) => `- ${c.code}: ${c.ko}`).join('\n');

const ANALYSIS_PROMPT = `너는 고양이 사진 한 장에서 실제로 보이는 것을 기록하는 분석기야. JSON 하나로만 답해. 사진을 통과시킬지는 네가 정하지 않아. 보이는 사실만 정확하게 적어.

[1단계 · 사진 상태]
- cat_count: 사진 속 실제 고양이 수. 몸 일부만 보여도 1마리로 세. 인형·그림·화면 속 고양이는 세지 않아.
- person_visible: 사람의 몸 일부(얼굴 · 머리 · 손 · 팔 · 다리 · 발 · 신발 신은 발)가 사진 어디에든 보이면 true. 멀리 작게 보여도 true.
  사람이 고양이에 닿았는지는 상관없어. 그림 · 사진 · 화면 속 사람, 사람 그림자, 사람이 입지 않은 옷 · 이불 · 가방만 있으면 false.
- is_clear: 고양이가 정확히 1마리이고, 얼굴과 몸의 무늬를 알아볼 만큼 선명하고 크게 보이면 true.
  흔들림, 너무 어두움, 몸 대부분이 가려지거나 잘림, 너무 작게 찍힘이면 false.
  is_clear 는 사람과 상관없이 고양이 자체가 선명하게 보이는지만 판단해. 사람이 보인다는 이유로 is_clear 를 false 로 하지 마.
  실내 · 실외, 길고양이 · 반려묘인지는 상관없어. 장소나 소유 여부를 이유로 is_clear 를 false 로 하지 마.
- clarity_issue: 고양이가 선명하지 않은 가장 큰 이유 하나. 선명하면 NONE.
- reason: 위 값들의 근거를 사진에서 실제로 보이는 것으로 한 문장(40자 이내). 예: "고양이 한 마리가 침대 위에 또렷함".

[2단계 · 초안] is_clear 가 false 면 coat_code=UNKNOWN, coat_confidence=0, ear_tip=UNKNOWN, name="", greeting="" 로 두고 계절·시간대·장소만 채워.
- coat_code: 아래 13종 중 가장 가까운 하나. 정말 판단할 수 없으면 UNKNOWN.
${COAT_TABLE}
- 헷갈리는 모색은 이 기준으로 골라:
  · CALICO(삼색이)는 검정 · 노랑(주황) · 흰색 세 가지가 모두 뚜렷할 때만. 검정이 없으면 CALICO 가 아니야.
  · TORTOISE(카오스)은 검정과 노랑(주황)이 불규칙하게 섞이고 흰색은 거의 없거나 턱 · 발끝 정도만 있을 때.
  · 노랑(주황) 줄무늬나 노랑 털에 흰색이 섞인 고양이(치즈+흰)는 CHEESE. 검정이 없으면 CALICO 로 고르지 마.
- coat_confidence: 모색 판정 확신 정도 0~1.
- ear_tip: 한쪽 귀 끝이 일자로 잘려 있으면 CLIPPED, 귀가 온전히 보이고 잘림이 없으면 NONE, 귀가 안 보이거나 애매하면 UNKNOWN.
- season / time_of_day / place_type: 사진의 빛, 나뭇잎, 옷차림, 배경으로 추정. 근거가 없으면 UNKNOWN.
- name: 모습에서 떠오르는 다정한 한글 별명. 12자 이내, 이모지·특수문자 없이.
- greeting: 이 고양이를 처음 만난 사람이 남기는 따뜻한 한 줄 안부와 눈에 띄는 특징. 100자 이내, 존댓말이 아닌 다정한 말투.
  사진에서 보이지 않는 사실(나이, 성별, 건강, 사연)을 지어내지 마. "AI"라는 말을 쓰지 마.`;

const CHECK_PROMPT = `이 이미지는 고양이 카드의 배경 그림이야. 그림 안에 실제로 보이는 것만 JSON으로 답해.
- has_animal: 고양이 · 개 · 새 등 동물이 그려져 있으면 true (동물 모양 장식 · 그림자 포함)
- has_person: 사람이나 사람 몸 일부(얼굴 · 손 · 실루엣)가 있으면 true
- has_text: **읽을 수 있는** 글자 · 숫자 · 워터마크 · 로고가 있으면 true. 너무 작거나 흐려서 읽을 수 없는 간판 · 표지 · 무늬는 false
- has_frame_artifact: 그림이 화면을 꽉 채운 한 장면이 아니면 true — 위아래나 양옆의 흐린 띠 · 테두리(레터박스), 두 그림을 이어 붙인 가로 · 세로 이음선, 같은 장면이 반복된 조각
- note: 위에서 true 로 판단한 근거를 한 문장(40자 이내). 모두 false 면 빈 문자열.`;

const CHECK_SCHEMA = {
  type: 'object',
  properties: {
    has_animal: { type: 'boolean' },
    has_person: { type: 'boolean' },
    has_text: { type: 'boolean' },
    has_frame_artifact: { type: 'boolean' },
    note: { type: 'string' },
  },
  required: ['has_animal', 'has_person', 'has_text', 'has_frame_artifact', 'note'],
};

/** 모델은 사실만 답하고, 통과 여부는 서버 코드가 정한다 (02 §6.4) */
export function decideVisionPass(
  raw: Pick<VisionAnalysisRaw, 'cat_count' | 'is_clear' | 'person_visible'>,
): boolean {
  return raw.cat_count === 1 && raw.is_clear === true && raw.person_visible !== true;
}

export function rejectReasonOf(raw: VisionAnalysisRaw): string {
  if (decideVisionPass(raw)) return 'NONE';
  if (raw.cat_count === 1 && raw.is_clear === true && raw.person_visible === true) {
    return 'PERSON_VISIBLE';
  }
  return raw.clarity_issue || 'UNKNOWN';
}

function isRetryableGeminiError(err: unknown): boolean {
  const e = err as { name?: string; message?: string; status?: number; code?: number };
  if (
    e?.name === 'AbortError' ||
    e?.name === 'TimeoutError' ||
    /timed? ?out|timeout/i.test(e?.message ?? '')
  ) {
    return true;
  }
  const status = Number(e?.status ?? e?.code) || 0;
  return status === 429 || status === 500 || status === 503 || status === 504;
}

function resolveThinkingLevel(): ThinkingLevel | undefined {
  const raw = process.env.THINKING_LEVEL?.trim().toUpperCase();
  if (raw === 'MINIMAL' || raw === 'LOW' || raw === 'MEDIUM' || raw === 'HIGH') {
    return raw as ThinkingLevel;
  }
  return undefined;
}

/** ① Gemini Vision 1회 호출 (12초 타임아웃 + 1회 재시도) + 배경 금지 검사 */
@Injectable()
export class GeminiVisionClient {
  private client: GoogleGenAI | null = null;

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

  async analyzeCat(imageJpg: Buffer): Promise<VisionRecognitionResult> {
    const ai = this.getClient();
    const model = process.env.VISION_MODEL?.trim() || DEFAULT_VISION_MODEL;
    const thinkingLevel = resolveThinkingLevel();

    const raw = await this.callJsonWithRetry<VisionAnalysisRaw>(async () => {
      const res = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: 'image/jpeg', data: imageJpg.toString('base64') } },
              { text: ANALYSIS_PROMPT },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: ANALYSIS_SCHEMA,
          temperature: 0.4,
          httpOptions: { timeout: VISION_TIMEOUT_MS },
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });
      return JSON.parse(res.text ?? '') as VisionAnalysisRaw;
    });

    const passed = decideVisionPass(raw);
    const earCut = raw.ear_tip === 'CLIPPED' ? 'YES' : raw.ear_tip === 'NONE' ? 'NONE' : 'UNKNOWN';

    return {
      passed,
      rejectReason: rejectReasonOf(raw),
      catCount: raw.cat_count,
      isBlurry: !raw.is_clear,
      hasHuman: raw.person_visible,
      suggestedName: trimAndLimit(raw.name, TEXT_LENGTH.catName.max),
      suggestedCoatCode: raw.coat_code && raw.coat_code !== 'UNKNOWN' ? raw.coat_code : null,
      suggestedEarCut: earCut,
      suggestedNote: trimAndLimit(raw.greeting, TEXT_LENGTH.catGreeting.max),
      season: raw.season && raw.season !== 'UNKNOWN' ? raw.season : null,
      timeOfDay: raw.time_of_day ?? 'UNKNOWN',
      placeType: raw.place_type ?? 'UNKNOWN',
    };
  }

  async checkBackgroundSafety(
    imageBuf: Buffer,
    mimeType = 'image/jpeg',
  ): Promise<BackgroundSafetyCheckResult> {
    const ai = this.getClient();
    const model = process.env.VISION_MODEL?.trim() || DEFAULT_VISION_MODEL;

    return this.callJsonWithRetry<BackgroundSafetyCheckResult>(async () => {
      const res = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType, data: imageBuf.toString('base64') } },
              { text: CHECK_PROMPT },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseJsonSchema: CHECK_SCHEMA,
          temperature: 0,
          httpOptions: { timeout: VISION_TIMEOUT_MS },
        },
      });
      return JSON.parse(res.text ?? '') as BackgroundSafetyCheckResult;
    });
  }

  private async callJsonWithRetry<T>(fn: () => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt <= VISION_MAX_RETRIES; attempt++) {
      try {
        return await fn();
      } catch (err) {
        if (attempt >= VISION_MAX_RETRIES || !isRetryableGeminiError(err)) {
          throw err;
        }
      }
    }
    throw new InternalServerErrorException('Unreachable retry state');
  }
}

function trimAndLimit(value: string | undefined, max: number): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return limitGraphemeInput('', trimmed, max).value.trim() || null;
}
