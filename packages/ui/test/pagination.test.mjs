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

test('첫 페이지에서 5개 번호와 마지막 페이지를 표시한다', () => {
  assert.deepEqual(getPagination(1284, 1).items, [1, 2, 3, 4, 5, 'after', 65]);
});

test('양쪽이 생략되면 현재 페이지의 앞뒤에 한 번호씩 표시한다', () => {
  assert.deepEqual(getPagination(1284, 33).items, [1, 'before', 32, 33, 34, 'after', 65]);
});

test('처음과 끝에 가까운 구간은 기존 5개 번호를 유지한다', () => {
  assert.deepEqual(getPagination(1284, 4).items, [1, 2, 3, 4, 5, 'after', 65]);
  assert.deepEqual(getPagination(1284, 5).items, [1, 'before', 4, 5, 6, 'after', 65]);
  assert.deepEqual(getPagination(1284, 62).items, [1, 'before', 61, 62, 63, 'after', 65]);
  assert.deepEqual(getPagination(1284, 63).items, [1, 'before', 61, 62, 63, 64, 65]);
});

test('6페이지 이하는 생략 없이 모두 표시한다', () => {
  assert.deepEqual(getPagination(120, 4).items, [1, 2, 3, 4, 5, 6]);
});

test('마지막 페이지를 한 번만 표시하고 범위를 벗어난 요청을 보정한다', () => {
  assert.deepEqual(getPagination(1284, 65).items, [1, 'before', 61, 62, 63, 64, 65]);
  assert.equal(getPagination(21, 3).current, 2);
  assert.equal(getPagination(21, 0).current, 1);
});

test('모든 페이지에서 현재 번호를 포함하고 건너뛴 구간에만 생략 부호를 둔다', () => {
  for (let last = 1; last <= 70; last++) {
    for (let page = 1; page <= last; page++) {
      const { items } = getPagination(last * 20, page);
      const numbers = items.filter((item) => typeof item === 'number');
      assert.equal(items[0], 1);
      assert.equal(items.at(-1), last);
      assert.ok(numbers.includes(page));
      assert.ok(numbers.length <= 6);
      if (items.includes('before') && items.includes('after')) {
        assert.deepEqual(items, [1, 'before', page - 1, page, page + 1, 'after', last]);
      }
      for (let i = 1; i < numbers.length; i++) {
        const gap = numbers[i] - numbers[i - 1];
        assert.ok(gap > 0);
        assert.equal(items.indexOf(numbers[i]) - items.indexOf(numbers[i - 1]), gap > 1 ? 2 : 1);
      }
    }
  }
});
