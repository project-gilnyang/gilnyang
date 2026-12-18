// ══════════════════════════════════════════════════════════════
// 👤 담당: D — GET care-logs?date 쿼리 DTO 검사 테스트
// 📍 이 파일: apps/server/src/care-logs/dto/get-care-logs-date.dto.test.ts
// 🔨 상태: 구현(2026-12-18) — 전역 검증 파이프로 ?date= 형식을 확인해요.
// ══════════════════════════════════════════════════════════════

import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { GetCareLogsQueryDto } from './get-care-logs-date.dto.js';

const pipe = createValidationPipe();

/** 컨트롤러의 @Query()에 들어가기 전 단계와 같아요. */
function validate(query: unknown): Promise<unknown> {
  return pipe.transform(query, { type: 'query', metatype: GetCareLogsQueryDto });
}

describe('GetCareLogsQueryDto', () => {
  it('?date=YYYY-MM-DD는 통과한다', async () => {
    await expect(validate({ date: '2026-12-03' })).resolves.toBeInstanceOf(GetCareLogsQueryDto);
  });

  it('date가 없거나 모양이 다르면 400', async () => {
    await expect(validate({})).rejects.toBeInstanceOf(BadRequestException);
    await expect(validate({ date: '12-03' })).rejects.toBeInstanceOf(BadRequestException);
  });
});
