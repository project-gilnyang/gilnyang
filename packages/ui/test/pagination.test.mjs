// Node 26의 TypeScript 지원을 사용해 브라우저와 추가 패키지 없이 계산만 검사한다.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ADMIN_PAGE_SIZE, getPagination } from '../src/components/Pagination/page-numbers.ts';

for (const [total, expected] of [
  [0, []],
  [1, [1]],
  [20, [1]],
  [21, [1, 2]],
  [40, [1, 2]],
  [41, [1, 2, 3]],
]) {
  test(`${total}건의 페이지 번호`, () => {
    assert.equal(ADMIN_PAGE_SIZE, 20);
    const { items, pageCount } = getPagination(total, 1);
    assert.deepEqual(items, expected);
    assert.equal(pageCount, expected.length);
  });
}

for (const [page, expected] of [
  [1, [1, 2, 3, 4, 5, 'after', 65]],
  [4, [1, 2, 3, 4, 5, 'after', 65]],
  [5, [1, 'before', 4, 5, 6, 'after', 65]],
  [6, [1, 'before', 5, 6, 7, 'after', 65]],
  [33, [1, 'before', 32, 33, 34, 'after', 65]],
  [60, [1, 'before', 59, 60, 61, 'after', 65]],
  [61, [1, 'before', 60, 61, 62, 'after', 65]],
  [62, [1, 'before', 61, 62, 63, 64, 65]],
  [63, [1, 'before', 61, 62, 63, 64, 65]],
  [65, [1, 'before', 61, 62, 63, 64, 65]],
]) {
  test(`전체 65페이지 중 ${page}페이지`, () => {
    assert.deepEqual(getPagination(1284, page).items, expected);
  });
}

test('6페이지 이하는 생략 없이 모두 표시한다', () => {
  assert.deepEqual(getPagination(120, 4).items, [1, 2, 3, 4, 5, 6]);
});

test('7페이지는 어느 위치에서든 생략하지 않는다', () => {
  for (let page = 1; page <= 7; page++) {
    assert.deepEqual(getPagination(140, page).items, [1, 2, 3, 4, 5, 6, 7]);
  }
});

test('8페이지는 4와 5 사이에서 두 번호를 생략하는 위치가 바뀐다', () => {
  assert.deepEqual(getPagination(160, 4).items, [1, 2, 3, 4, 5, 'after', 8]);
  assert.deepEqual(getPagination(160, 5).items, [1, 'before', 4, 5, 6, 7, 8]);
});

test('범위를 벗어난 요청을 보정한다', () => {
  assert.equal(getPagination(21, 3).current, 2);
  assert.equal(getPagination(21, 0).current, 1);
});

test('모든 위치에서 현재 번호를 포함하고 두 페이지 이상을 건너뛸 때만 생략한다', () => {
  for (let last = 1; last <= 70; last++) {
    for (let page = 1; page <= last; page++) {
      const { items } = getPagination(last * 20, page);
      const numbers = items.filter((item) => typeof item === 'number');
      assert.equal(items[0], 1);
      assert.equal(items.at(-1), last);
      assert.ok(numbers.includes(page));
      assert.ok(numbers.length <= 7);
      if (items.includes('before') && items.includes('after')) {
        assert.deepEqual(items, [1, 'before', page - 1, page, page + 1, 'after', last]);
      }
      for (let i = 1; i < numbers.length; i++) {
        const gap = numbers[i] - numbers[i - 1];
        assert.ok(gap === 1 || gap >= 3, `전체 ${last} 중 ${page}페이지에서 한 번호만 생략됨`);
        assert.equal(items.indexOf(numbers[i]) - items.indexOf(numbers[i - 1]), gap > 1 ? 2 : 1);
      }
    }
  }
});
