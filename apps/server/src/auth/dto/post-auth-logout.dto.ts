// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/auth/dto/post-auth-logout.dto.ts
// 🔨 상태: 구현(2026-12-30)
// 🔗 협력 및 연결 — post-auth-oauth-provider.dto.ts, post-auth-refresh.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// POST /api/v1/auth/logout | 가드 M, A
// 쿠키 2개 삭제 + 이 브라우저 웹 푸시 구독 삭제
// class-validator + Swagger @ApiProperty; 실제 필드/타입은 담당 정책 §8 확인. 이모지 길이는 GraphemeLength.

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUrl, MaxLength } from 'class-validator';

// 🧭 로그아웃 요청 body예요. 보내도 되고 안 보내도 되는 "선택" 값 하나뿐이에요.
//   { "endpoint": "https://fcm.googleapis.com/..." }  ← 이 브라우저의 푸시 주소. 있으면 그 구독 1개를 지워요.
//   body가 없거나 endpoint가 없으면 쿠키만 지워요(알림을 안 켠 사람, 푸시 미지원 브라우저).
export class PostAuthLogoutRequest {
  @ApiPropertyOptional({
    example: 'https://fcm.googleapis.com/...',
    description: '이 브라우저의 웹 푸시 주소. 있으면 그 구독 1개를 지워요',
  })
  @IsOptional()
  @MaxLength(2048)
  @IsUrl({ protocols: ['https'], require_protocol: true })
  endpoint?: string;
}
