// 담당 E · A4. Node 기본 테스트로 순수 검증 규칙만 실행한다. 브라우저·DB·서버 불필요.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isValidNotice } from '../src/features/notices/utils/notice-schema.ts';
import { noticeErrorMessage } from '../src/features/notices/utils/notice-error.ts';
import {
  noticeCreateUrl,
  noticeDetailUrl,
  noticeEditUrl,
  noticeListUrl,
  parseNoticeId,
  parseNoticePage,
} from '../src/features/notices/utils/notice-params.ts';

const notice = { title: '공', content: '지' };

for (const [field, max] of [
  ['title', 40],
  ['content', 2000],
]) {
  for (const [length, accepted] of [
    [0, false],
    [1, true],
    [max, true],
    [max + 1, false],
  ]) {
    test(`${field} · ${length}자`, () => {
      assert.equal(isValidNotice({ ...notice, [field]: '가'.repeat(length) }), accepted);
    });
  }
  test(`${field} · 공백만 있는 값 거부`, () => {
    for (const value of [' ', '\t', '\n', '\u3000', '\n \r\t']) {
      assert.equal(isValidNotice({ ...notice, [field]: value }), false);
    }
  });
  test(`${field} · 단일·복합 이모지를 한 글자씩 세고 앞뒤 공백도 상한에 포함`, () => {
    const value = '가'.repeat(max - 2) + '🐱👨‍👩‍👧';
    assert.equal(isValidNotice({ ...notice, [field]: value }), true);
    assert.equal(isValidNotice({ ...notice, [field]: ' ' + value }), false);
    assert.equal(isValidNotice({ ...notice, [field]: value + ' ' }), false);
  });
}

test('제목과 본문의 공백·줄바꿈·HTML 모양 문자열을 그대로 둔다', () => {
  const original = Object.freeze({ title: '  제목 ', content: '\n<b>🐱</b>\n ' });
  assert.equal(isValidNotice(original), true);
  assert.deepEqual(original, { title: '  제목 ', content: '\n<b>🐱</b>\n ' });
});

test('페이지는 안전한 양의 정수만 허용한다', () => {
  for (const value of [
    undefined,
    ['2', '3'],
    '',
    '0',
    '-1',
    '1.5',
    '2e2',
    '03',
    ' 2',
    '9007199254740992',
  ]) {
    assert.equal(parseNoticePage(value), 1);
  }
  assert.equal(parseNoticePage('3'), 3);
  assert.equal(parseNoticePage(String(Number.MAX_SAFE_INTEGER)), Number.MAX_SAFE_INTEGER);
});

test('잘못된 ID는 API를 호출하지 않도록 걸러낸다', () => {
  for (const value of ['', '0', '-1', '01', '42x', '2e2', '2147483648', '../1']) {
    assert.equal(parseNoticeId(value), null);
  }
  assert.equal(parseNoticeId('1'), 1);
  assert.equal(parseNoticeId('2147483647'), 2147483647);
});

test('목록·작성·상세·수정은 복귀할 페이지를 보존한다', () => {
  assert.equal(noticeListUrl(3), '/notices?page=3');
  assert.equal(noticeCreateUrl(3), '/notices/new?page=3');
  assert.equal(noticeDetailUrl(42, 3), '/notices/42?page=3');
  assert.equal(noticeEditUrl(42, 3), '/notices/42/edit?page=3');
});

function apiError(status, code, message) {
  return { isAxiosError: true, response: { status, data: { code, message } } };
}

test('공통 오류 코드 문구가 서버 문구보다 우선한다', () => {
  assert.equal(
    noticeErrorMessage(apiError(409, 'STATE_CHANGED', 'ignored'), 'save'),
    '상태가 바뀌었어요. 다시 확인해 주세요.',
  );
});

for (const [action, fallback] of [
  ['save', '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'],
  ['delete', '삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'],
]) {
  test(`${action} · 400 서버 문구와 404 안내를 유지한다`, () => {
    const message = '입력값을 확인해 주세요.';
    assert.equal(noticeErrorMessage(apiError(400, 'VALIDATION_FAILED', message), action), message);
    assert.equal(noticeErrorMessage(apiError(404, 'NOT_FOUND'), action), '페이지를 찾을 수 없어요');
  });

  test(`${action} · 네트워크 단절로 응답이 없으면 동작별 문구를 사용한다`, () => {
    assert.equal(noticeErrorMessage({ isAxiosError: true, code: 'ERR_NETWORK' }, action), fallback);
    assert.equal(noticeErrorMessage(new Error('offline'), action), fallback);
  });

  test(`${action} · 500 내부 오류를 노출하지 않고 동작별 문구를 사용한다`, () => {
    for (const message of [undefined, 'internal detail']) {
      const error = apiError(500, 'INTERNAL_SERVER_ERROR', message);
      assert.equal(noticeErrorMessage(error, action), fallback);
    }
  });

  test(`${action} · 400에 표시할 문구가 없으면 동작별 문구를 사용한다`, () => {
    for (const message of [undefined, '', '   ', {}]) {
      assert.equal(noticeErrorMessage(apiError(400, 'INVALID', message), action), fallback);
    }
  });
}
