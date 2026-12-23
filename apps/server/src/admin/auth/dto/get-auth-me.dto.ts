// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/auth/dto/get-auth-me.dto.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — post-auth-login.dto.ts, post-auth-logout.dto.ts, auth.controller.ts.
// 📚 근거 — 01 §7.1, 06 §8.2.
// ══════════════════════════════════════════════════════════════
//
// GET /api/admin/v1/auth/me | 가드 Adm
// 사이드바 `Account`에 보여 줄 운영자 이메일
import { ApiProperty } from '@nestjs/swagger';

export class GetAdminMeResponseDto {
  @ApiProperty({ description: '로그인한 운영자 이메일' })
  email: string;
}
