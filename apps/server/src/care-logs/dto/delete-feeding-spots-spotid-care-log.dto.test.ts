// ══════════════════════════════════════════════════════════════
// 👤 담당: D — DELETE care-log 쿼리 DTO 검사 테스트
// 📍 이 파일: apps/server/src/care-logs/dto/delete-feeding-spots-spotid-care-log.dto.test.ts
// 🔨 상태: 구현(2026-12-18) — 전역 검증 파이프로 ?targetDate= 형식을 확인해요.
// ══════════════════════════════════════════════════════════════

import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { DeleteFeedingSpotsSpotIdCareLogQueryDto } from './delete-feeding-spots-spotid-care-log.dto.js';

const pipe = createValidationPipe();

/** 컨트롤러의 @Query()에 들어가기 전 단계와 같아요. */
function validate(query: unknown): Promise<unknown> {
  return pipe.transform(query, {
    type: 'query',
    metatype: DeleteFeedingSpotsSpotIdCareLogQueryDto,
  });
}

describe('DeleteFeedingSpotsSpotIdCareLogQueryDto', () => {
  it('?targetDate=YYYY-MM-DD는 통과한다', async () => {
    await expect(validate({ targetDate: '2026-12-18' })).resolves.toBeInstanceOf(
      DeleteFeedingSpotsSpotIdCareLogQueryDto,
    );
  });

  it('targetDate가 없거나 모양이 다르면 400', async () => {
    await expect(validate({})).rejects.toBeInstanceOf(BadRequestException);
    await expect(validate({ targetDate: '2026/12/18' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('모르는 쿼리가 오면 400', async () => {
    await expect(validate({ targetDate: '2026-12-18', x: '1' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
