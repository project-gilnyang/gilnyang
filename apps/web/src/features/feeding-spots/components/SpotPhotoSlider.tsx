'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 밥자리 사진 슬라이더
// 📍 이 파일: apps/web/src/features/feeding-spots/components/SpotPhotoSlider.tsx
// 🔨 상태: 구현(2026-12-24)
// 📚 근거 — 03 §6.4 · §6.9, Figma ⑥ ~ ⑩-2 · ㉞ (83:2 · 83:29 · 83:56 · 83:106 · 156:230 · 662:720)
// ══════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';

import { SafeImage } from '@gilnyang/ui';

import * as styles from './SpotPhotoSlider.css';

/** 사진을 옆으로 넘겨 보고 오른쪽 아래에 `1 / 3`을 보여 줘요. (03 §6.9) */
export function SpotPhotoSlider({ photos, alias }: { photos: string[]; alias: string }) {
  const [viewportRef, embla] = useEmblaCarousel();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!embla) return;
    const sync = () => setIndex(embla.selectedScrollSnap());
    embla.on('select', sync).on('reInit', sync);
    return () => {
      embla.off('select', sync).off('reInit', sync);
    };
  }, [embla]);

  return (
    <div className={styles.root}>
      <div ref={viewportRef} className={styles.viewport}>
        <div className={styles.track}>
          {(photos.length > 0 ? photos : [null]).map((src, i) => (
            <div key={src ?? 'empty'} className={styles.slide}>
              <SafeImage src={src} alt={`${alias} 사진 ${i + 1}`} className={styles.image} />
            </div>
          ))}
        </div>
      </div>
      {photos.length > 1 && (
        <p className={styles.counter}>
          {index + 1} / {photos.length}
        </p>
      )}
    </div>
  );
}
