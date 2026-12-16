// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 데이터 접근 계층 (`cats`, `cat_cares`)
// 📍 이 파일: apps/server/src/cats/cats.repository.ts
// 🔨 상태: Level 2 스텁 — A PrismaService 구현 후 실제 쿼리 연결 필요.
// 🔗 협력 및 연결 — cats.service.ts, care.service.ts.
// 📚 근거 — 02 §5.4·§5.7, ERD cats · cat_cares.
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';

/**
 * 남에게 보여도 되는 고양이 카드 공통 필터 조건 (02 §5.7).
 * - deletedAt IS NULL
 * - isHiddenByAdmin = false
 * - author.status = 'ACTIVE' (정지 계정 카드 숨김)
 */
export const PUBLIC_CAT_FILTER = {
  deletedAt: null,
  isHiddenByAdmin: false,
  author: { status: 'ACTIVE' },
} as const;

export type PublicCatFilter = typeof PUBLIC_CAT_FILTER;

@Injectable()
export class CatsRepository {
  // TODO(A): constructor(private readonly prisma: PrismaService) {}
}
