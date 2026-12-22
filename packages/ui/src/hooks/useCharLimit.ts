// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 글자 수 상한 입력 훅
// 📍 이 파일: packages/ui/src/hooks/useCharLimit.ts
// 🔨 상태: 구현(2026-12-22). 판단 로직은 @gilnyang/shared `reduceCharLimit`(Vitest), 이 훅은 이벤트 연결 · 커서 복원만 한다.
// 🔗 협력 및 연결 — packages/shared/src/utils/char-limit.ts, count-graphemes.ts, TEXT_LENGTH(policy.constants.ts)
// 📚 근거 — 05 §3.2(글자 수 상한), 05 §6.1(useCharLimit), 07 §3.4(react-hook-form).
//
// - 상한을 넘는 입력을 막고 `(N/최대)` 카운터 문자열을 돌려준다. 카운터 UI는 쓰는 화면이 그린다.
// - 한글 조합 중(compositionstart~compositionend)에는 자르지 않고, 조합이 끝난 뒤 넘쳤으면 자른다.
// - 브라우저 maxLength는 쓰지 않는다(Safari에서 조합 중 한글을 자르고 이모지를 2자로 셈).
// - input · textarea 모두 쓸 수 있다. react-hook-form은 useController의 field를 그대로 넘긴다(ref · onBlur 병합).
// - 'use client': React 훅을 쓰므로 붙인다. 없으면 @gilnyang/ui를 import하는 서버 컴포넌트(not-found 등) 빌드가 실패한다.
'use client';

import {
  type ChangeEvent,
  type CompositionEvent,
  type FocusEvent,
  type Ref,
  type RefCallback,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';

import { type CharLimitEvent, countGraphemes, reduceCharLimit } from '@gilnyang/shared';

type TextElement = HTMLInputElement | HTMLTextAreaElement;

export interface UseCharLimitOptions<T extends TextElement> {
  /** 상한 글자 수. `TEXT_LENGTH`의 max를 넘긴다. */
  max: number;
  /** 제어 입력 값 */
  value: string;
  /** 상한을 적용한 값을 받는다. react-hook-form은 `field.onChange`를 그대로 넘긴다. */
  onChange: (value: string) => void;
  /** 포커스가 빠질 때 함께 부를 함수. react-hook-form은 `field.onBlur`(touched 처리)를 넘긴다. */
  onBlur?: () => void;
  /** 입력 요소 ref. react-hook-form은 `field.ref`(오류 시 focus)를 넘긴다. 내부 ref와 병합한다. */
  ref?: Ref<T>;
}

export interface UseCharLimitResult<T extends TextElement> {
  /** 현재 글자 수(countGraphemes). 조합 중 잠깐 넘쳐도 max까지만 보인다. */
  count: number;
  max: number;
  /** `(N/최대)` */
  counterText: string;
  /** input · textarea에 펼쳐 넣는 속성 */
  inputProps: {
    ref: RefCallback<T>;
    value: string;
    onChange: (event: ChangeEvent<T>) => void;
    onCompositionStart: (event: CompositionEvent<T>) => void;
    onCompositionEnd: (event: CompositionEvent<T>) => void;
    onBlur: (event: FocusEvent<T>) => void;
  };
}

function assignRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

/**
 * 글자 수 상한 입력 훅입니다. 이모지 1개를 1자로 셉니다.
 *
 * @example 일반 상태
 * ```tsx
 * const [note, setNote] = useState('');
 * const limit = useCharLimit<HTMLTextAreaElement>({ max: TEXT_LENGTH.spotMemo.max, value: note, onChange: setNote });
 * <textarea {...limit.inputProps} />
 * <span>{limit.counterText}</span>
 * ```
 *
 * @example react-hook-form
 * ```tsx
 * const { field } = useController({ control, name: 'alias' });
 * const alias = useCharLimit<HTMLInputElement>({
 *   max: TEXT_LENGTH.spotAlias.max,
 *   value: field.value,
 *   onChange: field.onChange,
 *   onBlur: field.onBlur,
 *   ref: field.ref,
 * });
 * <input name={field.name} {...alias.inputProps} />
 * ```
 */
export function useCharLimit<T extends TextElement = HTMLInputElement>({
  max,
  value,
  onChange,
  onBlur,
  ref,
}: UseCharLimitOptions<T>): UseCharLimitResult<T> {
  const elementRef = useRef<T | null>(null);
  const stateRef = useRef({ composing: false, committed: value });
  const pendingCaretRef = useRef<number | null>(null);

  // 밖에서 값이 바뀌면(폼 reset 등) 기준값을 맞춘다. 조합 중에는 무시한다.
  useLayoutEffect(() => {
    stateRef.current = reduceCharLimit(stateRef.current, { type: 'sync', value }, max).state;
  }, [value, max]);

  const applyPendingCaret = useCallback(() => {
    const element = elementRef.current;
    const caret = pendingCaretRef.current;
    if (!element || caret === null) return;
    pendingCaretRef.current = null;
    if (element.value.length >= caret) element.setSelectionRange(caret, caret);
  }, []);

  // 자른 값이 반영된 뒤 커서를 넣은 부분 끝으로 되돌린다(값이 바뀌어 다시 그려진 경우).
  useLayoutEffect(() => {
    applyPendingCaret();
  });

  const dispatch = useCallback(
    (event: CharLimitEvent) => {
      const step = reduceCharLimit(stateRef.current, event, max);
      stateRef.current = step.state;
      if (!step.emit) return;
      onChange(step.emit.value);
      if (step.emit.caret !== null) {
        pendingCaretRef.current = step.emit.caret;
        // 값이 그대로라 다시 그리지 않는 경우(상한에서 입력 차단)에도 React가 값을 되돌린 뒤 커서를 맞춘다.
        requestAnimationFrame(applyPendingCaret);
      }
    },
    [max, onChange, applyPendingCaret],
  );

  const mergedRef = useCallback<RefCallback<T>>(
    (node) => {
      elementRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  const count = Math.min(countGraphemes(value), max);

  return {
    count,
    max,
    counterText: `(${count}/${max})`,
    inputProps: {
      ref: mergedRef,
      value,
      onChange: (event) =>
        dispatch({
          type: 'change',
          value: event.currentTarget.value,
          isComposing: (event.nativeEvent as InputEvent).isComposing,
        }),
      onCompositionStart: () => dispatch({ type: 'compositionStart' }),
      onCompositionEnd: (event) =>
        dispatch({ type: 'compositionEnd', value: event.currentTarget.value }),
      onBlur: (event) => {
        dispatch({ type: 'blur', value: event.currentTarget.value });
        onBlur?.();
      },
    },
  };
}
