// 담당 E · A7 운영자 초대 코드
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  changeFilter,
  initialParams,
  listUrl,
  parseParams,
} from '../src/features/invite-codes/utils/invite-code-params.ts';
import {
  canRevoke,
  issueBody,
  labels,
  stepCount,
  userDisplay,
} from '../src/features/invite-codes/utils/invite-code-status.ts';
import { inviteFailure } from '../src/features/invite-codes/utils/invite-code-error.ts';

test('기본 목록과 잘못된 페이지·상태·중복 값 복원', () => {
  for (const page of [undefined, '-1', '0', '1.1', '03', '9007199254740992', ['1', '2']])
    assert.equal(listUrl(parseParams({ page, status: 'ALL', q: ['q'] })), '/invite-codes');
  assert.equal(listUrl(initialParams), '/invite-codes');
});
test('검색·필터 변경 시 첫 페이지, 특수 문자는 URL에서 보존', () => {
  const parsed = parseParams({ page: '12', status: 'USED', q: '  20%_&+  ' });
  assert.equal(listUrl(parsed), '/invite-codes?status=USED&q=20%25_%26%2B&page=12');
  assert.equal(
    listUrl(changeFilter('UNUSED', parsed.q)),
    '/invite-codes?status=UNUSED&q=20%25_%26%2B',
  );
  assert.equal(listUrl(changeFilter(undefined, '  ')), '/invite-codes');
});
test('검색 40자에 복합 이모지 한 글자 포함', () => {
  const text = '가'.repeat(39) + '👨‍👩‍👧';
  assert.equal(parseParams({ q: '  ' + text + '나  ' }).q, text);
});
test('상태와 폐기 버튼 노출', () => {
  assert.deepEqual(labels, { UNUSED: '사용 전', USED: '사용됨', REVOKED: '폐기' });
  for (const status of Object.keys(labels)) assert.equal(canRevoke(status), status === 'UNUSED');
});
test('사용자가 없으면 링크 없이 표시하고, 탈퇴 회원도 A3 상세로 연결한다', () => {
  assert.deepEqual(userDisplay(null), { label: '-', href: null });
  assert.deepEqual(userDisplay({ userId: 44, nickname: null }), {
    label: '탈퇴한 사용자',
    href: '/users/44',
  });
  assert.deepEqual(userDisplay({ userId: 5, nickname: '길냥' }), {
    label: '길냥',
    href: '/users/5',
  });
});
test('스테퍼는 1~10, 비어 있는 메모 생략, 원문 유지', () => {
  assert.equal(stepCount(1, -1), 1);
  assert.equal(stepCount(10, 1), 10);
  assert.equal(stepCount(1, 1), 2);
  assert.equal(stepCount(10, -1), 9);
  assert.deepEqual(issueBody(1, '   '), { count: 1 });
  assert.deepEqual(issueBody(10, ' 메모 '), { count: 10, memo: ' 메모 ' });
});
const http = (status, code, message) => ({
  isAxiosError: true,
  response: { status, data: { code, message } },
});
test('401은 로그인, 폐기 409·404는 모달 닫기 및 목록 갱신', () => {
  assert.equal(inviteFailure(http(401), 'issue').kind, 'unauthorized');
  assert.deepEqual(inviteFailure(http(409, 'INVITE_CODE_ALREADY_USED', '기타'), 'revoke'), {
    kind: 'refresh',
    message: '이미 사용된 코드예요.',
  });
  assert.deepEqual(inviteFailure(http(404), 'revoke'), {
    kind: 'refresh',
    message: '요청한 내용을 찾을 수 없어요.',
  });
  assert.equal(inviteFailure(http(404), 'issue').kind, 'error');
  assert.equal(inviteFailure(http(409, 'CONFLICT'), 'revoke').kind, 'error');
});
test('공통 문구 우선, 400 문구 유지', () => {
  assert.equal(
    inviteFailure(http(400, 'INVITE_LIMIT_REACHED', '기타'), 'issue').message,
    '더 이상 발급할 수 없어요.',
  );
  assert.equal(
    inviteFailure(http(400, 'VALIDATION_FAILED', '입력 확인'), 'issue').message,
    '입력 확인',
  );
});
test('네트워크·500·빈 문구는 모달을 유지하고 동작별 문구 사용', () => {
  for (const error of [
    new Error('offline'),
    http(500, 'INTERNAL_SERVER_ERROR', '비공개 상세'),
    http(400, 'BAD_REQUEST', ' '),
  ]) {
    assert.deepEqual(inviteFailure(error, 'issue'), {
      kind: 'error',
      message: '발급하지 못했어요. 잠시 후 다시 시도해 주세요.',
    });
    assert.deepEqual(inviteFailure(error, 'revoke'), {
      kind: 'error',
      message: '폐기하지 못했어요. 잠시 후 다시 시도해 주세요.',
    });
  }
});
