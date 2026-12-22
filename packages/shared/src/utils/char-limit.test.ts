// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 글자 수 상한 입력 제한 테스트 (Vitest)
// 📍 이 파일: packages/shared/src/utils/char-limit.test.ts
// 📚 근거 — 05 §3.2(넘으면 입력 차단, 한글 조합 중 안 자름, 이모지 1자), 05 §6.1 useCharLimit.
//
// 실행: pnpm --filter @gilnyang/shared test
// 브라우저 이벤트 순서는 reduceCharLimit에 같은 순서로 넣어 재현한다(실제 키보드 동작은 ui-preview에서 확인).
import { describe, expect, it } from 'vitest';

import {
  type CharLimitEvent,
  type CharLimitResult,
  type CharLimitState,
  clampGraphemes,
  limitGraphemeInput,
  reduceCharLimit,
} from './char-limit.js';
import { countGraphemes } from './count-graphemes.js';

/** 이벤트를 차례로 넣고 마지막 상태와 내보낸 값 목록을 돌려준다. */
function run(initial: string, max: number, events: CharLimitEvent[]) {
  let state: CharLimitState = { composing: false, committed: initial };
  const emitted: CharLimitResult[] = [];
  for (const event of events) {
    const step = reduceCharLimit(state, event, max);
    state = step.state;
    if (step.emit) emitted.push(step.emit);
  }
  return { state, emitted, last: emitted.at(-1) };
}

describe('limitGraphemeInput', () => {
  it('상한 안이면 그대로 두고 커서를 건드리지 않는다', () => {
    expect(limitGraphemeInput('고양', '고양이', 3)).toEqual({ value: '고양이', caret: null });
  });

  it('상한 초과: 끝에 입력하면 넘친 만큼만 들어가지 않는다', () => {
    expect(limitGraphemeInput('고양', '고양이다', 3)).toEqual({ value: '고양이', caret: 3 });
  });

  it('이미 상한이면 새 입력이 들어가지 않는다(입력 차단)', () => {
    expect(limitGraphemeInput('고양이', '고양이야', 3)).toEqual({ value: '고양이', caret: 3 });
  });

  it('이모지는 1자로 세고 중간에서 쪼개지 않는다', () => {
    const family = '👨‍👩‍👧';
    const result = limitGraphemeInput('냥', `냥${family}🐱🇰🇷`, 3);
    expect(result.value).toBe(`냥${family}🐱`);
    expect(countGraphemes(result.value)).toBe(3);
    // 커서는 UTF-16 인덱스라 이모지 길이만큼 뒤에 있다
    expect(result.caret).toBe(`냥${family}🐱`.length);
  });

  it('중간 삽입: 앞뒤 기존 글자는 지키고 넣은 부분만 자른다', () => {
    // '가나|다' 사이에 'ABC'를 넣었는데 상한 5
    expect(limitGraphemeInput('가나다', '가나ABC다', 5)).toEqual({ value: '가나AB다', caret: 4 });
  });

  it('선택 영역 교체: 지워진 글자 자리만큼 넣을 수 있다', () => {
    // '가[나다]라'를 선택해 'ABCD'로 바꿈, 상한 4 → 남은 '가'·'라' 2자 + 2자
    expect(limitGraphemeInput('가나다라', '가ABCD라', 4)).toEqual({ value: '가AB라', caret: 3 });
  });

  it('붙여넣기: 붙여넣은 글의 뒷부분만 잘린다', () => {
    expect(limitGraphemeInput('밥', '밥자리에 고양이가 왔어요', 6)).toEqual({
      value: '밥자리에 고',
      caret: 6,
    });
  });

  it('처음 값이 이미 상한을 넘으면 앞에서부터 상한까지만 남긴다', () => {
    expect(limitGraphemeInput('가나다라마', '가나다라마바', 3)).toEqual({
      value: '가나다',
      caret: 3,
    });
  });

  it('clampGraphemes: 이모지 단위로 앞에서부터 자른다', () => {
    expect(clampGraphemes('🐱🐱🐱', 2)).toBe('🐱🐱');
    expect(clampGraphemes('고양', 5)).toBe('고양');
  });
});

describe('reduceCharLimit — 이벤트 순서', () => {
  it('조합 종료 없이 시작이 반복돼도 입력값을 비우거나 커서를 옮기지 않는다', () => {
    // 미리보기에서 관찰한 input.value를 그대로 전달한다. 한글 조합은 IME가 담당한다.
    const typed = ['ㅂ', 'ㅏ', 'ㅅ', 'ㅏ'];
    let state: CharLimitState = { composing: false, committed: '' };
    for (const value of typed) {
      const start = reduceCharLimit(state, { type: 'compositionStart' }, 5);
      expect(start.emit).toBeNull();
      const change = reduceCharLimit(start.state, { type: 'change', value, isComposing: true }, 5);
      expect(change.emit).toEqual({ value, caret: null });
      expect(change.state).toEqual({ composing: true, committed: '' });
      state = change.state;
    }
  });

  it('한글 조합 중에는 상한을 넘어도 자르지 않고, 조합이 끝나면 자른다', () => {
    const { emitted, state } = run('고양', 3, [
      { type: 'compositionStart' },
      { type: 'change', value: '고양ㅇ', isComposing: true },
      { type: 'change', value: '고양이', isComposing: true },
      { type: 'change', value: '고양이ㄷ', isComposing: true }, // 조합 중: 4자지만 그대로
      { type: 'compositionEnd', value: '고양이ㄷ' },
    ]);
    expect(emitted.map((e) => e.value)).toEqual(['고양ㅇ', '고양이', '고양이ㄷ', '고양이']);
    expect(emitted.at(-1)).toEqual({ value: '고양이', caret: 3 });
    expect(state).toEqual({ composing: false, committed: '고양이' });
  });

  it('조합 중 change는 받은 값을 그대로 emit한다(제어 입력이 DOM 값을 되돌리지 않도록)', () => {
    // 조합 중에 onChange를 부르지 않으면 value가 그대로라 React가 DOM을 이전 값으로 되돌려 조합이 깨진다.
    const typed = ['ㅇ', '아', '안', '안ㄴ', '안녀', '안녕'];
    const { emitted, state } = run('', 5, [
      { type: 'compositionStart' },
      ...typed.map((value) => ({ type: 'change' as const, value, isComposing: true })),
    ]);
    expect(emitted).toEqual(typed.map((value) => ({ value, caret: null })));
    // 조합 중에는 기준값을 바꾸지 않는다(자르기는 조합이 끝난 뒤)
    expect(state).toEqual({ composing: true, committed: '' });
  });

  it('조합 종료 뒤 input이 한 번 더 와도(Safari) 결과가 같다', () => {
    const { last, state } = run('고양', 3, [
      { type: 'compositionStart' },
      { type: 'change', value: '고양이다', isComposing: true },
      { type: 'compositionEnd', value: '고양이다' },
      { type: 'change', value: '고양이다', isComposing: false }, // 늦게 온 input
    ]);
    expect(last).toEqual({ value: '고양이', caret: 3 });
    expect(state.committed).toBe('고양이');
  });

  it('isComposing만 오고 compositionstart가 없어도 조합 중으로 보고 자르지 않는다', () => {
    const { last } = run('고양이', 3, [{ type: 'change', value: '고양이ㅇ', isComposing: true }]);
    expect(last).toEqual({ value: '고양이ㅇ', caret: null });
  });

  it('조합 중 중간 삽입도 조합이 끝난 뒤 넣은 부분만 자른다', () => {
    const { last } = run('가다', 3, [
      { type: 'compositionStart' },
      { type: 'change', value: '가나다', isComposing: true },
      { type: 'change', value: '가나라다', isComposing: true },
      { type: 'compositionEnd', value: '가나라다' },
    ]);
    expect(last).toEqual({ value: '가나다', caret: 2 });
  });

  it('compositionend 없이 blur되면 blur에서 마무리한다', () => {
    const { last, state } = run('고양', 3, [
      { type: 'compositionStart' },
      { type: 'change', value: '고양이다', isComposing: true },
      { type: 'blur', value: '고양이다' },
    ]);
    expect(last).toEqual({ value: '고양이', caret: 3 });
    expect(state.composing).toBe(false);
  });

  it('조합 중이 아니면 blur는 아무것도 내보내지 않는다', () => {
    expect(run('고양', 3, [{ type: 'blur', value: '고양' }]).emitted).toEqual([]);
  });

  it('sync: 밖에서 바뀐 값(폼 reset)을 기준으로 삼고, 조합 중에는 무시한다', () => {
    expect(run('고양이', 3, [{ type: 'sync', value: '' }]).state.committed).toBe('');
    const composing = run('고양', 3, [
      { type: 'compositionStart' },
      { type: 'sync', value: '고양이다' },
    ]);
    expect(composing.state.committed).toBe('고양');
  });

  it('붙여넣기(조합 아님)는 바로 자른다', () => {
    const { last } = run('밥', 4, [{ type: 'change', value: '밥자리 고양이' }]);
    expect(last).toEqual({ value: '밥자리 ', caret: 4 });
  });

  it('상한에서 이모지 입력은 차단된다', () => {
    const { last } = run('🐱🐱', 2, [{ type: 'change', value: '🐱🐱🐶' }]);
    expect(last).toEqual({ value: '🐱🐱', caret: 4 });
  });
});
