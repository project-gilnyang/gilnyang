// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 카드 기울이기 훅 (마우스 · 손가락을 따라 기울고 빛이 따라감)
// 📍 이 파일: packages/cat-card/src/components/CatCard/useCardTilt.ts
// 🔨 상태: 라이브러리 없이 pointer 이벤트 + requestAnimationFrame으로 직접 구현(2026-12-18 결정).
//   - 마우스: 카드 위에 올리면 기울고, 나가면 천천히 제자리로 돌아온다.
//   - 손가락 · 펜: 누른 채 움직이는 동안 기울고, 떼면 돌아온다. 카드 위에서는 스크롤 · 지도 이동을 막는다(CSS `touch-action: none`).
//   - 끌었다 뗀 경우는 탭이 아니므로 `wasDragged()`로 상세 이동(onPressCard)을 막는다.
//   - 움직임 줄이기 설정이면 아무것도 하지 않는다. 휴대폰 기울기(자이로)는 쓰지 않는다.
//   값은 React 상태가 아니라 카드 요소의 CSS 변수(`TILT_VARS`)에 바로 써서 다시 그리기를 하지 않는다.
// 📚 참고 — poke-holo.simey.me의 기울기 · 빛 표현을 보고 직접 작성(코드는 가져오지 않음, 원본은 GPL-3.0).
// ══════════════════════════════════════════════════════════════
'use client';

import { type PointerEvent, useCallback, useEffect, useRef } from 'react';

import { TILT_VARS } from './tiltVars';

/** 가장 많이 기우는 각도(도) */
const MAX_TILT = 12;
/** 한 프레임에 목표까지 다가가는 비율. 작을수록 부드럽고 느리다 */
const EASE = 0.14;
/** 이만큼(px) 넘게 움직이면 탭이 아니라 끌기로 본다 */
const DRAG_THRESHOLD = 6;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

interface TiltState {
  rotateX: number;
  rotateY: number;
  /** 0 ~ 100 (%) */
  pointerX: number;
  pointerY: number;
  active: number;
}

const REST: TiltState = { rotateX: 0, rotateY: 0, pointerX: 50, pointerY: 50, active: 0 };
const KEYS = Object.keys(REST) as (keyof TiltState)[];

/** current를 target 쪽으로 한 프레임만큼 옮긴다. 다 닿았으면 true */
function stepToward(current: TiltState, target: TiltState): boolean {
  let settled = true;
  for (const key of KEYS) {
    const diff = target[key] - current[key];
    if (Math.abs(diff) > 0.01) {
      current[key] += diff * EASE;
      settled = false;
    } else {
      current[key] = target[key];
    }
  }
  return settled;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(REDUCED_MOTION).matches;
}

export function useCardTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const currentRef = useRef<TiltState>({ ...REST });
  const targetRef = useRef<TiltState>({ ...REST });
  const frameRef = useRef<number | null>(null);
  const pressRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRef = useRef(false);

  const write = useCallback((s: TiltState) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty(TILT_VARS.rotateX, `${s.rotateX.toFixed(2)}deg`);
    el.style.setProperty(TILT_VARS.rotateY, `${s.rotateY.toFixed(2)}deg`);
    el.style.setProperty(TILT_VARS.pointerX, `${s.pointerX.toFixed(2)}%`);
    el.style.setProperty(TILT_VARS.pointerY, `${s.pointerY.toFixed(2)}%`);
    el.style.setProperty(TILT_VARS.active, s.active.toFixed(3));
  }, []);

  /** 목표에 닿을 때까지 매 프레임 조금씩 다가간다. 이미 돌고 있으면 목표만 바뀐 채 계속 돈다 */
  const run = useCallback(() => {
    if (frameRef.current !== null) return;
    const step = () => {
      const settled = stepToward(currentRef.current, targetRef.current);
      write(currentRef.current);
      frameRef.current = settled ? null : requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  }, [write]);

  const aim = useCallback(
    (event: PointerEvent<T>) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
      const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
      // 누른 곳이 살짝 들어가는 방향으로 기운다
      targetRef.current = {
        rotateX: (0.5 - y) * 2 * MAX_TILT,
        rotateY: (x - 0.5) * 2 * MAX_TILT,
        pointerX: x * 100,
        pointerY: y * 100,
        active: 1,
      };
      run();
    },
    [run],
  );

  const rest = useCallback(() => {
    targetRef.current = { ...REST };
    run();
  }, [run]);

  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<T>) => {
      if (prefersReducedMotion()) return;
      // 손가락 · 펜은 누르고 있을 때만 (마우스는 올려만 둬도)
      if (event.pointerType !== 'mouse' && !pressRef.current) return;
      const press = pressRef.current;
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_THRESHOLD) {
        draggedRef.current = true;
      }
      aim(event);
    },
    [aim],
  );

  const onPointerDown = useCallback(
    (event: PointerEvent<T>) => {
      pressRef.current = { x: event.clientX, y: event.clientY };
      draggedRef.current = false;
      if (prefersReducedMotion()) return;
      // 손가락이 카드 밖으로 나가도 뗄 때까지 따라가게 한다
      if (event.pointerType !== 'mouse') event.currentTarget.setPointerCapture?.(event.pointerId);
      aim(event);
    },
    [aim],
  );

  const onPointerEnd = useCallback(
    (event: PointerEvent<T>) => {
      pressRef.current = null;
      if (event.pointerType !== 'mouse') rest();
    },
    [rest],
  );

  const onPointerLeave = useCallback(() => {
    pressRef.current = null;
    rest();
  }, [rest]);

  /** 방금 누른 것이 끌기였는지 (탭이면 false). 한 번 읽으면 지운다 */
  const wasDragged = useCallback(() => {
    const dragged = draggedRef.current;
    draggedRef.current = false;
    return dragged;
  }, []);

  return {
    ref,
    wasDragged,
    handlers: {
      onPointerMove,
      onPointerDown,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onPointerLeave,
    },
  };
}
