// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/post-guardian-invite-codes-check.dto.ts
// 🔨 상태: 구현(2026-12-23). 정책 04 · 06에 없는 API(Figma `인증하기` 단계, 사용자 결정, 정책 미개정).
// 🔗 협력 및 연결 — invite-codes(E check), post-guardian-promote-by-code.dto.ts
// 📚 근거 — Figma ㉘~㉚(98:75 · 98:96 · 98:117), 위저드 Step 3(80:2 · 80:23 · 80:44) · Step 4(79:72)
//
// POST /api/v1/guardian/invite-codes/check | 가드 M, A, S
// 코드를 쓰지 않고 쓸 수 있는지만 확인 + 발급한 수호집사 닉네임. 실패는 승급과 같은 400 INVALID_INVITE_CODE.

import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class PostGuardianInviteCodesCheckDto {
  @ApiProperty({ example: 'GN-5JRV-3MKC', description: '입력한 그대로 보내도 돼요(서버가 정리)' })
  @IsString()
  code: string;
}

export class PostGuardianInviteCodesCheckResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '연남_대장집사',
    description:
      '발급자 표시. 수호집사 코드면 닉네임, 운영자 코드면 `운영자`, 발급한 수호집사가 탈퇴했으면 null(화면 문구 미정)',
  })
  issuerNickname: string | null;
}
