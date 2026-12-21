// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 서버 조회 (SSR · generateMetadata · opengraph-image 공용)
// 📍 이 파일: apps/web/src/features/cats/server.ts
// 🔨 상태: 구현 — 쿠키 없이 NestJS 내부 주소로 fetch (React.cache로 동일 요청 1회 공유).
// 📚 근거 — 02 §6.14 (SEO · 공유 미리보기).
// ══════════════════════════════════════════════════════════════
import { cache } from 'react';

import type { GetCatsCatIdResponseDto } from '@gilnyang/api/user';

const SERVER_API_ORIGIN =
  process.env.NODE_ENV === 'development' ? 'http://localhost:4000' : 'http://server:4000';

/**
 * 비로그인 기준으로 공개 고양이 상세를 조회합니다.
 * 삭제·숨김·작성자 정지(404)이거나 잘못된 ID면 `null`을 반환합니다.
 */
export const fetchPublicCat = cache(
  async (catId: number): Promise<GetCatsCatIdResponseDto | null> => {
    if (!Number.isInteger(catId) || catId < 1) return null;

    try {
      const response = await fetch(`${SERVER_API_ORIGIN}/api/v1/cats/${catId}`, {
        cache: 'no-store',
      });
      if (!response.ok) return null;
      return (await response.json()) as GetCatsCatIdResponseDto;
    } catch {
      return null;
    }
  },
);
