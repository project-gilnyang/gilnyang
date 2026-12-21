// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 CatCard (358×500)
// 📍 이 파일: packages/cat-card/src/components/CatCard/CatCard.tsx
// 🔨 상태: Figma 일반 4속성(`191:325` · `191:366` · `191:407` · `191:448`) · 레어(`191:489`) 기준. 목업 데이터로 먼저 배포.
//   번호 줄은 번호 · 속성만 보인다(`NO. 012 · 햇살 속성`). AI 이름 초안은 카드에 저장하지 않아 넣지 않는다(2026-12-18 결정).
// 🔗 협력 및 연결 — `㊺` 발급 오버레이(B) · `④` 지도 카드 오버레이(C) · 어드민 `A6`가 쓴다. Props 계약은 types.ts.
// 📚 근거 — 02 §6.10.
// ══════════════════════════════════════════════════════════════
'use client';

import { clsx } from 'clsx';
import type { KeyboardEvent } from 'react';

import { ATTRIBUTE_DISPLAYS, findCoat } from '../../coats';
import {
  EAR_CUT_LABELS,
  formatCatalogNo,
  formatKstShortDate,
  formatKstYear,
  WITHDRAWN_NICKNAME,
} from '../../format';
import type { CatCardProps } from '../../types';
import * as styles from './CatCard.css';
import { CatCardArt } from './CatCardArt';
import { useCardTilt } from './useCardTilt';
import { useFitName } from './useFitName';

/** 아트 창 안 ✦ 위치 (Figma 좌표, 아트 창 기준) */
const SPARKLES = [
  { left: 14, top: 14, size: 12 },
  { left: 18, top: 190, size: 12 },
  { left: 130, top: 10, size: 12 },
  { left: 282, top: 18, size: 16 },
  { left: 284, top: 196, size: 16 },
  { left: 240, top: 120, size: 16 },
] as const;

export function CatCard({ card, popularBadge = false, onPressCard, className }: CatCardProps) {
  const { ref: nameRef, size: nameSize } = useFitName<HTMLParagraphElement>(card.name);

  const rare = card.isRare;
  const metal = rare ? styles.metal.gold : styles.metal.silver;
  const attribute = ATTRIBUTE_DISPLAYS[card.attribute];
  const coat = findCoat(card.coatCode);
  const catalogNo = formatCatalogNo(card.catalogNo);
  const pressable = Boolean(onPressCard);

  const tilt = useCardTilt<HTMLDivElement>();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPressCard?.();
    }
  };

  // 카드를 끌어 기울인 뒤 뗀 것은 탭이 아니므로 상세로 가지 않는다
  const handleClick = () => {
    if (tilt.wasDragged()) return;
    onPressCard?.();
  };

  return (
    <div className={clsx(styles.wrapper, className)}>
      {popularBadge && <span className={styles.popularBadge}>🔥 동네 인기냥</span>}

      <div
        ref={tilt.ref}
        className={styles.card({ attribute: card.attribute, rare, pressable })}
        {...tilt.handlers}
        {...(pressable && {
          role: 'button',
          tabIndex: 0,
          'aria-label': `${card.name} NO. ${catalogNo} 상세 보기`,
          onClick: handleClick,
          onKeyDown: handleKeyDown,
        })}
      >
        <div
          className={styles.body({ attribute: card.attribute, rare })}
          style={
            !rare && card.bodyBgUrl ? { backgroundImage: `url("${card.bodyBgUrl}")` } : undefined
          }
        />
        {/* 레어: 손가락 · 마우스 위치를 따라 흐르는 무지개 (본문 판 아래) */}
        {rare && <div className={styles.foil} aria-hidden />}
        {rare && (
          <>
            <div className={styles.rareHeaderPanel} />
            <div className={styles.rareTextPanel} />
          </>
        )}
        {/* 일반 + AI 본문 배경: 이름 · 글이 그림에 묻히지 않게 반투명 판 */}
        {!rare && card.bodyBgUrl && (
          <>
            <div className={styles.bodyHeaderPanel} />
            <div className={styles.bodyTextPanel} />
          </>
        )}

        {/* 헤더 */}
        <span className={clsx(styles.gradePill, metal)}>{rare ? '💎 레어' : '일반'}</span>
        <p ref={nameRef} className={clsx(styles.name, styles.nameSize[nameSize])} title={card.name}>
          {card.name}
        </p>
        <span className={styles.attributeBadge({ attribute: card.attribute })} aria-hidden>
          {attribute.emoji}
        </span>

        {/* 아트 창 */}
        <div className={clsx(styles.artBezel, metal)}>
          <div className={clsx(styles.artWindow, rare && styles.artInRare)}>
            <CatCardArt card={card} cutoutArea="card">
              {SPARKLES.map((s) => (
                <span
                  key={`${s.left}-${s.top}`}
                  className={styles.sparkle({ rare })}
                  style={{ left: s.left, top: s.top, fontSize: s.size }}
                  aria-hidden
                >
                  ✦
                </span>
              ))}
              {rare && <div className={styles.holo} aria-hidden />}
            </CatCardArt>
          </div>
        </div>

        <div className={clsx(styles.numberRibbon, metal)}>
          {`NO. ${catalogNo}  ·  ${attribute.label} 속성`}
        </div>

        {/* 스킬 줄 */}
        <span className={styles.coatIcon({ attribute: card.attribute })} aria-hidden>
          {coat?.emoji ?? '🐾'}
        </span>
        <p className={styles.coatText}>{coat ? `${coat.name} · ${coat.description}` : ''}</p>
        {card.isFieldVerified && <span className={styles.verifiedChip}>✅ 현장인증</span>}

        {/* 본문 */}
        {card.note && <p className={styles.note}>{card.note}</p>}

        {/* 리본 3칸 */}
        <span className={clsx(styles.infoCell.region, metal)} title={card.regionName}>
          <span className={styles.infoCellText}>📍 {card.regionName}</span>
        </span>
        <span className={clsx(styles.infoCell.date, metal)}>
          <span className={styles.infoCellText}>📅 {formatKstShortDate(card.createdAt)}</span>
        </span>
        <span className={clsx(styles.infoCell.earCut, metal)}>
          <span className={styles.infoCellText}>{EAR_CUT_LABELS[card.earCut]}</span>
        </span>

        {/* 푸터 */}
        <p className={styles.footer}>
          <span className={styles.foundBy}>Found by</span>
          <span className={styles.nickname}>{card.authorNickname ?? WITHDRAWN_NICKNAME}</span>
        </p>
        <span className={styles.copyright({ rare })}>© {formatKstYear(card.createdAt)} 길냥</span>

        {/* 손가락 · 마우스를 따라가는 빛 (맨 위, 누르기는 통과) */}
        <div className={styles.glare} aria-hidden />
      </div>
    </div>
  );
}
