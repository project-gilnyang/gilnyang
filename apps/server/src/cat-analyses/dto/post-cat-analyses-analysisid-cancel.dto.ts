// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 응답 DTO (AI 분석 취소)
// 📍 이 파일: apps/server/src/cat-analyses/dto/post-cat-analyses-analysisid-cancel.dto.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cat-analyses.controller.ts, cat-analyses.service.ts.
// 📚 근거 — 02 §6.3·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { ApiProperty } from '@nestjs/swagger';

export class PostCatAnalysisCancelResponseDto {
  @ApiProperty({ example: true })
  cancelled: boolean;
}
