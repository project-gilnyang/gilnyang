// ══════════════════════════════════════════════════════════════
// 👤 담당: D — PUT care-memo 요청 DTO 검사 테스트
// 📍 이 파일: apps/server/src/care-logs/dto/put-feeding-spots-spotid-care-memo.dto.test.ts
// 🔨 상태: 구현(2026-12-18) — 전역 검증 파이프로 DTO 형식 규칙을 확인해요.
// ══════════════════════════════════════════════════════════════
//
// 글자 수(0~200, 이모지 1자)와 날짜 모양은 서비스가 아니라 이 DTO가 맡아요.
// 실제 서버와 같은 전역 파이프(createValidationPipe)에 요청 본문을 넣어 통과 · 거절을 봐요.

import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { PutFeedingSpotsSpotIdCareMemoDto } from './put-feeding-spots-spotid-care-memo.dto.js';

const pipe = createValidationPipe();

/** 컨트롤러의 @Body()에 들어가기 전 단계와 같아요. */
function validate(body: unknown): Promise<unknown> {
  return pipe.transform(body, { type: 'body', metatype: PutFeedingSpotsSpotIdCareMemoDto });
}

const DATE = '2026-12-18';

describe('PutFeedingSpotsSpotIdCareMemoDto', () => {
  it('0자는 통과한다 (오늘 메모 삭제 요청)', async () => {
    await expect(validate({ targetDate: DATE, content: '' })).resolves.toBeInstanceOf(
      PutFeedingSpotsSpotIdCareMemoDto,
    );
  });

  it('이모지 포함 정확히 200자는 통과한다', async () => {
    const content = '🐈‍⬛'.repeat(200); // JS length로는 800이지만 글자 수는 200
    await expect(validate({ targetDate: DATE, content })).resolves.toBeDefined();
  });

  it('201자면 400', async () => {
    await expect(validate({ targetDate: DATE, content: '가'.repeat(201) })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('content가 없거나 문자열이 아니면 400', async () => {
    await expect(validate({ targetDate: DATE })).rejects.toBeInstanceOf(BadRequestException);
    await expect(validate({ targetDate: DATE, content: 3 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('targetDate가 YYYY-MM-DD 모양이 아니면 400', async () => {
    await expect(validate({ targetDate: '12/18', content: '메모' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('DTO에 없는 필드가 오면 400', async () => {
    await expect(validate({ targetDate: DATE, content: '메모', extra: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
