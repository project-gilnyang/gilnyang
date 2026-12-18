// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 이름 글자 크기 맞추기 훅
// 📍 이 파일: packages/cat-card/src/components/CatCard/useFitName.ts
// 🔨 상태: 기본 20px로 재서 칸(200px)을 넘으면 16px로 한 번 줄인다. 그래도 넘치면 CSS 말줄임이 처리한다.
//   웹 글꼴을 다 받은 뒤 폭이 달라질 수 있어 `document.fonts.ready` 뒤에 한 번 더 잰다.
// 📚 근거 — 02 §6.10 넘칠 때 규칙.
// ══════════════════════════════════════════════════════════════
'use client';

import { useLayoutEffect, useRef, useState } from 'react';

import { NAME_FONT_SIZE } from './palette';

export type NameSize = keyof typeof NAME_FONT_SIZE;

export function useFitName<T extends HTMLElement>(name: string) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<NameSize>('large');

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;

    const fit = () => {
      if (cancelled) return;
      // 클래스와 상관없이 20px 기준으로 재고 원래 값으로 돌린다
      const prev = el.style.fontSize;
      el.style.fontSize = `${NAME_FONT_SIZE.large}px`;
      const overflow = el.scrollWidth > el.clientWidth;
      el.style.fontSize = prev;
      setSize(overflow ? 'small' : 'large');
    };

    fit();
    void document.fonts?.ready.then(fit);
    return () => {
      cancelled = true;
    };
  }, [name]);

  return { ref, size };
}
