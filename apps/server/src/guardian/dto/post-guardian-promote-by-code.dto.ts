// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/post-guardian-promote-by-code.dto.ts
// 🔨 상태: 구현(2026-12-23). 성공은 204 본문 없음(사용자 결정, 정책 미개정).
// 🔗 협력 및 연결 — neighborhood-input.dto.ts, post-guardian-invite-codes-check.dto.ts
// 📚 근거 — 04 §6.15 · §8.3 #13 · §8.4 요청 예시
//
// POST /api/v1/guardian/promote-by-code | 가드 M, A, S
// 초대 코드 즉시 승급 (E `consume` → A `promote` → C `setInitial`)
// code 정리(공백 · 대문자 · 하이픈)와 형식 검사는 서비스에서 해요 — 형식이 틀려도 400 INVALID_INVITE_CODE 한 가지로 답하려고요.

import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsString,
  ValidateNested,
} from 'class-validator';

import { NeighborhoodInputDto } from './neighborhood-input.dto.js';

export class PostGuardianPromoteByCodeDto {
  @ApiProperty({ example: 'GN-5JRV-3MKC', description: '입력한 그대로 보내도 돼요(서버가 정리)' })
  @IsString()
  code: string;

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
