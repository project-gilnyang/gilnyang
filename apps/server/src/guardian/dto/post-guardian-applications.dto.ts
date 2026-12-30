// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/post-guardian-applications.dto.ts
// 🔨 상태: 구현(2026-12-23). 성공은 201 + 접수된 신청(GuardianApplicationDto).
// 🔗 협력 및 연결 — neighborhood-input.dto.ts, get-guardian-applications-me.dto.ts, uploads(B, 증빙 키 형식)
// 📚 근거 — 04 §6.16 · §8.3 #15 · §8.4 요청 예시, 02 §6(비공개 키 private/evidence/<userId>/<UUID>.webp)
//
// POST /api/v1/guardian/applications | 가드 M, A, S
// 승급 B 신청 (사진 1~5 · 소개 20~200 · 동네 1~2)
// 사진 키가 "내가 올린 것"인지(가운데 userId)는 요청한 사람을 알아야 해서 서비스에서 확인해요.

import { PHOTO_COUNT, TEXT_LENGTH } from '@gilnyang/shared';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';

import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';
import { NeighborhoodInputDto } from './neighborhood-input.dto.js';

/** B 공용 업로드가 만드는 증빙 사진 키 모양 */
export const EVIDENCE_KEY_PATTERN = /^private\/evidence\/\d+\/[0-9a-f-]{36}\.webp$/;

export class PostGuardianApplicationsDto {
  // 이모지 1개는 1자로 세요(countGraphemes).
  @GraphemeLength(
    TEXT_LENGTH.guardianApplicationIntro.min,
    TEXT_LENGTH.guardianApplicationIntro.max,
  )
  @ApiProperty({
    example: '연남동 골목에서 2년째 고양이 세 마리 밥을 챙기고 있어요.',
    minLength: TEXT_LENGTH.guardianApplicationIntro.min,
    maxLength: TEXT_LENGTH.guardianApplicationIntro.max,
  })
  @IsString()
  intro: string;

  @ApiProperty({
    type: [String],
    minItems: PHOTO_COUNT.guardianApplication.min,
    maxItems: PHOTO_COUNT.guardianApplication.max,
    example: ['private/evidence/42/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3f.webp'],
    description: 'POST /uploads/images (purpose GUARDIAN_EVIDENCE)가 돌려준 키, 보여 줄 순서대로',
  })
  @IsArray()
  @ArrayMinSize(PHOTO_COUNT.guardianApplication.min)
  @ArrayMaxSize(PHOTO_COUNT.guardianApplication.max)
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(EVIDENCE_KEY_PATTERN, { each: true })
  imageKeys: string[];

  @ApiProperty({
    type: [NeighborhoodInputDto],
    minItems: 1,
    maxItems: 2,
    description: '거점 1, 2 순서',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @ArrayUnique((n: NeighborhoodInputDto) => n.regionCode)
  @ValidateNested({ each: true })
  @Type(() => NeighborhoodInputDto)
  neighborhoods: NeighborhoodInputDto[];
}
