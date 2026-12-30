// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/post-guardian-invite-codes-check.dto.ts
// 🔨 상태: 구현(2026-12-23). Figma `인증하기` 단계용 API(04 §8.3 16번 · 06, 2026-12-24 정책 반영 확인). 응답에 issuerType 추가(2026-12-23, ㉚ 문구용).
// 🔗 협력 및 연결 — invite-codes(E check), post-guardian-promote-by-code.dto.ts
// 📚 근거 — Figma ㉘~㉚(98:75 · 98:96 · 98:117), 위저드 Step 3(80:2 · 80:23 · 80:44) · Step 4(79:72)
//
// POST /api/v1/guardian/invite-codes/check | 가드 M, A, S
// 코드를 쓰지 않고 쓸 수 있는지만 확인 + 발급자 종류 · 표시 이름. 실패는 승급과 같은 400 INVALID_INVITE_CODE.
// issuerType으로 프론트가 문구를 고르고(예: 수호집사만 `@닉네임`), issuerNickname은 그대로 보여 줘도 되는 표시 이름이에요.

import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class PostGuardianInviteCodesCheckDto {
  @ApiProperty({ example: 'GN-5JRV-3MKC', description: '입력한 그대로 보내도 돼요(서버가 정리)' })
  @IsString()
  code: string;
}

/** 발급자 종류. WITHDRAWN = 발급한 수호집사가 탈퇴함(닉네임이 없어요) */
export const INVITE_ISSUER_TYPES = ['USER', 'ADMIN', 'WITHDRAWN'] as const;
export type InviteIssuerType = (typeof INVITE_ISSUER_TYPES)[number];

export class PostGuardianInviteCodesCheckResponseDto {
  @ApiProperty({
    enum: INVITE_ISSUER_TYPES,
    enumName: 'InviteIssuerType',
    example: 'USER',
    description: '발급자 종류: USER 수호집사 · ADMIN 운영자 · WITHDRAWN 탈퇴한 수호집사',
  })
  issuerType: InviteIssuerType;

  @ApiProperty({
    example: '연남_대장집사',
    description:
      '발급자 표시. 수호집사 코드면 닉네임, 운영자 코드면 `운영자`, 발급한 수호집사가 탈퇴했으면 `탈퇴한 사용자`',
  })
  issuerNickname: string;
}
