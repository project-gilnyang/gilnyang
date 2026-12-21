// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCardArt (카드 사진 영역만)
// 📍 이 파일: packages/cat-card/src/components/CatCard/CatCardArt.tsx
// 🔨 상태: CatCard 아트 창과 `⑤` 상세 · `㉝` · `㉓` 안부 탭의 사진 영역이 같이 쓴다(카드 프레임 없이).
//   AI 배경(`artBgUrl`)이 없으면 속성 그라데이션, 누끼를 못 불러오면 `#F3F4F5` + `🐱`.
//   패키지는 next를 모르므로 `next/image` 대신 `<img>`를 쓴다(서명 URL이라 최적화도 쓰지 않음).
// 📚 근거 — 02 §6.5 · §6.10 · §6.11.
// ══════════════════════════════════════════════════════════════
'use client';

import { clsx } from 'clsx';
import { type ReactNode, useState } from 'react';

import type { CatCardData } from '../../types';
import * as styles from './CatCardArt.css';
import { attributeGradient } from './palette';

export interface CatCardArtProps {
  card: Pick<CatCardData, 'name' | 'attribute' | 'cutoutImageUrl' | 'artBgUrl'>;
  /** 누끼를 놓는 영역. `card`는 카드 아트 창, `scene`(기본)은 상세 · 정보 입력 · 안부 탭 타일 */
  cutoutArea?: 'card' | 'scene';
  className?: string;
  /** 아트 위에 겹칠 장식 (CatCard의 ✦ · 홀로그램) */
  children?: ReactNode;
}

export function CatCardArt({ card, cutoutArea = 'scene', className, children }: CatCardArtProps) {
  // 실패한 주소를 기억해, 주소가 바뀌면 다시 시도한다
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !card.cutoutImageUrl || failedUrl === card.cutoutImageUrl;

  const background = card.artBgUrl
    ? `url("${card.artBgUrl}") center / cover no-repeat`
    : attributeGradient(card.attribute);

  return (
    <div
      className={clsx(styles.root, failed && styles.failed, className)}
      style={failed ? undefined : { background }}
    >
      {failed ? (
        <span className={styles.fallbackEmoji} role="img" aria-label={`${card.name} 사진 없음`}>
          🐱
        </span>
      ) : (
        <img
          className={styles.cutout[cutoutArea]}
          src={card.cutoutImageUrl}
          alt={card.name}
          draggable={false}
          onError={() => setFailedUrl(card.cutoutImageUrl)}
        />
      )}
      {children}
    </div>
  );
}
