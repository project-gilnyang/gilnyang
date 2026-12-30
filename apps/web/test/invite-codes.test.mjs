// 담당 E · MY14·MY15 수호집사 초대 코드
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendIssued,
  atLimit,
  canCopy,
  copyMessage,
} from '../src/features/invite-codes/utils/invite-code-state.ts';
import { inviteError } from '../src/features/invite-codes/utils/invite-code-error.ts';

test('평생 3개 한도, 사용 전 코드만 복사', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(atLimit), [false, false, false, true, true]);
  assert.equal(canCopy('USED'), false);
  assert.equal(canCopy('UNUSED'), true);
});
test('연속 발급만 목록 끝에 붙이고 중복이나 건너뛴 발급은 다시 조회', () => {
  const empty = { items: [], issuedCount: 0 };
  const item = { code: 'GN-ABCD-EFGH', status: 'UNUSED', createdAt: '2026-12-29T09:00:00+09:00' };
  const result = { ...item, issuedCount: 1 };
  const next = appendIssued(empty, result);
  assert.deepEqual(next, { items: [item], issuedCount: 1 });
  assert.equal(appendIssued(undefined, result), undefined);
  assert.equal(appendIssued(next, result), next);
  assert.equal(appendIssued(next, { ...result, issuedCount: 2 }), next);
  assert.equal(appendIssued(empty, { ...result, issuedCount: 2 }), empty);
});
test('복사 성공과 권한 거절, API 미지원', async () => {
  let value;
  assert.equal(
    await copyMessage('code', async (code) => {
      value = code;
    }),
    '코드를 복사했어요.',
  );
  assert.equal(value, 'code');
  for (const write of [
    () => Promise.reject(new Error()),
    () => {
      throw new TypeError();
    },
  ]) {
    assert.equal(
      await copyMessage('code', write),
      '복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요.',
    );
  }
});
const failure = (status, code) =>
  inviteError({ isAxiosError: true, response: { status, data: { code } } });
test('한도와 네트워크·서버 실패 구분', () => {
  assert.deepEqual(failure(400, 'INVITE_LIMIT_REACHED'), {
    kind: 'limit',
    message: '더 이상 발급할 수 없어요.',
  });
  assert.deepEqual(inviteError(new Error()), {
    kind: 'failure',
    message: '발급하지 못했어요. 잠시 후 다시 시도해 주세요.',
  });
  assert.equal(failure(500, 'INVITE_LIMIT_REACHED').kind, 'failure');
});
test('일반 집사 접근 거부와 전역 처리 오류 구분', () => {
  assert.equal(failure(403, 'FORBIDDEN').kind, 'forbidden');
  assert.equal(failure(403, 'USER_SUSPENDED').kind, 'global');
  assert.equal(failure(401, 'UNAUTHORIZED').kind, 'global');
  assert.equal(failure(503, 'MAINTENANCE').kind, 'global');
});
