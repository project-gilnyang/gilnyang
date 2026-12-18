// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCard 데이터 · Props 계약 (C의 `④` · 어드민 `A6`와 공유)
// 📍 이 파일: packages/cat-card/src/types.ts
// 📚 근거 — 02 §6.10 Props 계약. 바꾸면 C · E에 알린다.
// ══════════════════════════════════════════════════════════════

export type CatAttribute = 'SUN' | 'FOREST' | 'WATER' | 'MOON';
export type EarCutStatus = 'NONE' | 'YES' | 'UNKNOWN';

export interface CatCardData {
  id: number;
  /** NO. 001 (3자리 0 채움, 1000+는 4자리) */
  catalogNo: number;
  /** 최대 12자 */
  name: string;
  /** 모색 13종 코드 (coats.ts) */
  coatCode: string;
  attribute: CatAttribute;
  earCut: EarCutStatus;
  /** 한 줄 안부, 최대 100자 */
  note: string | null;
  /** 구+동 */
  regionName: string;
  /** true면 레어 B안 */
  isRare: boolean;
  /** true면 ✅ 현장인증 칩 */
  isFieldVerified: boolean;
  cutoutImageUrl: string;
  /** 아트 창 배경. null이면 속성 그라데이션 */
  artBgUrl: string | null;
  /** 카드 본문(Body) 배경. null이면 속성 그라데이션 */
  bodyBgUrl: string | null;
  /** null이면 '탈퇴한 사용자' */
  authorNickname: string | null;
  /** ISO 8601 */
  createdAt: string;
}

export interface CatCardProps {
  card: CatCardData;
  /** `④`에서만 care_count >= 5일 때 true (`㊺`는 false) */
  popularBadge?: boolean;
  /** `④`에서 카드 탭 → `⑤` 상세 */
  onPressCard?: () => void;
  className?: string;
}
