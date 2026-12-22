// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/utils/char-limit.ts
// 📍 이 파일: packages/shared/src/utils/char-limit.ts
// 🔨 상태: 작성(2026-12-22). 테스트: char-limit.test.ts (Vitest).
// 🔗 협력 및 연결 — packages/ui `useCharLimit`(이 함수에 입력 이벤트를 연결만 함), count-graphemes.ts.
// 📚 근거 — 05 §3.2(글자 수 상한: 넘으면 입력 차단, 한글 조합 중 안 자름, 이모지 1자, maxLength 안 씀), 05 §6.1, 00 §5.4.
//
// 글자 수 상한 입력 제한의 "판단"만 하는 순수 함수다. React · DOM에 의존하지 않아 shared Vitest로 시험한다.
// - limitGraphemeInput: 이전 값과 새 값을 글자(grapheme) 단위로 비교해 새로 들어온 부분만 남은 자리만큼 넣는다.
// - reduceCharLimit: 조합 시작 · 입력 · 조합 끝 · blur 이벤트 순서를 받아 다음 상태와 내보낼 값을 정한다.
//   브라우저마다 조합이 끝날 때 이벤트 순서가 달라도(Safari는 compositionend 뒤에 input이 한 번 더 올 수 있음)
//   "마지막으로 받아들인 값(committed)"과 비교하므로 같은 결과가 나온다.

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

function toGraphemes(text: string): string[] {
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

/** 앞에서부터 `max`글자까지만 남긴다. */
export function clampGraphemes(text: string, max: number): string {
  const graphemes = toGraphemes(text);
  return graphemes.length <= max ? text : graphemes.slice(0, Math.max(0, max)).join('');
}

export interface CharLimitResult {
  /** 상한을 적용한 값 */
  value: string;
  /** 잘랐으면 커서를 둘 위치(UTF-16 인덱스, 넣은 부분 끝). 자르지 않았으면 null(브라우저 커서 그대로) */
  caret: number | null;
}

/**
 * `prev`(받아들인 값)에서 `next`(브라우저가 만든 값)로 바뀔 때 상한 `max`를 적용한다.
 *
 * - 상한 안이면 `next` 그대로.
 * - 넘으면 앞뒤 공통 부분은 지키고 **새로 들어온 부분만** 남은 자리만큼 넣는다.
 *   그래서 중간 삽입 · 선택 영역 교체 · 붙여넣기에서도 기존 글자는 지워지지 않고, 이미 상한이면 새 입력이 들어가지 않는다.
 * - `prev` 자체가 상한을 넘었으면(처음 값이 긴 경우) 앞에서부터 `max`글자만 남긴다.
 *
 * @example
 * limitGraphemeInput('고양', '고양이🐱', 3) // { value: '고양이', caret: 3 }
 */
export function limitGraphemeInput(prev: string, next: string, max: number): CharLimitResult {
  const nextG = toGraphemes(next);
  if (nextG.length <= max) return { value: next, caret: null };

  const prevG = toGraphemes(prev);
  const shorter = Math.min(prevG.length, nextG.length);

  let prefix = 0;
  while (prefix < shorter && prevG[prefix] === nextG[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < shorter - prefix &&
    prevG[prevG.length - 1 - suffix] === nextG[nextG.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const allowed = max - (prefix + suffix);
  if (allowed < 0) {
    const value = nextG.slice(0, max).join('');
    return { value, caret: value.length };
  }

  const head =
    nextG.slice(0, prefix).join('') +
    nextG
      .slice(prefix, nextG.length - suffix)
      .slice(0, allowed)
      .join('');
  const tail = suffix > 0 ? nextG.slice(nextG.length - suffix).join('') : '';
  return { value: head + tail, caret: head.length };
}

export interface CharLimitState {
  /** 한글 등 IME 조합 중인지 */
  composing: boolean;
  /** 마지막으로 받아들인(상한 안인) 값. 조합 중에는 바꾸지 않는다. */
  committed: string;
}

export type CharLimitEvent =
  | { type: 'compositionStart' }
  /** isComposing: 브라우저 이벤트의 `nativeEvent.isComposing` */
  | { type: 'change'; value: string; isComposing?: boolean }
  | { type: 'compositionEnd'; value: string }
  | { type: 'blur'; value: string }
  /** 밖에서 값이 바뀌었을 때(폼 reset 등). 조합 중이 아니면 committed를 맞춘다. */
  | { type: 'sync'; value: string };

export interface CharLimitStep {
  state: CharLimitState;
  /** 부모에 넘길 값. 없으면 아무것도 넘기지 않는다. */
  emit: CharLimitResult | null;
}

/** 입력 이벤트 하나를 받아 다음 상태와 내보낼 값을 정한다(순수 함수). */
export function reduceCharLimit(
  state: CharLimitState,
  event: CharLimitEvent,
  max: number,
): CharLimitStep {
  switch (event.type) {
    case 'compositionStart':
      return { state: { ...state, composing: true }, emit: null };

    case 'change': {
      // 조합 중에는 자르지 않고 그대로 넘긴다(자르면 IME가 깨짐).
      if (state.composing || event.isComposing) {
        return { state, emit: { value: event.value, caret: null } };
      }
      const result = limitGraphemeInput(state.committed, event.value, max);
      return { state: { composing: false, committed: result.value }, emit: result };
    }

    case 'compositionEnd': {
      const result = limitGraphemeInput(state.committed, event.value, max);
      return { state: { composing: false, committed: result.value }, emit: result };
    }

    case 'blur': {
      // compositionend 없이 포커스가 빠지는 키보드가 있어 조합 중이었으면 여기서 마무리한다.
      if (!state.composing) return { state, emit: null };
      const result = limitGraphemeInput(state.committed, event.value, max);
      return { state: { composing: false, committed: result.value }, emit: result };
    }

    case 'sync':
      if (state.composing) return { state, emit: null };
      return { state: { ...state, committed: event.value }, emit: null };
  }
}
