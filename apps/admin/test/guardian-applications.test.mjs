// 담당 E · A2 화면 순수 규칙. API, 브라우저, DB 없이 실행한다.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL } from 'node:url';
import {
  parseApplicationPage,
  parseApplicationParams,
  changeFilter,
  parseApplicationId,
  applicationDetailUrl,
  applicationListUrl,
  applicantUrl,
} from '../src/features/guardian-applications/utils/application-params.ts';
import {
  statusLabel,
  applicationState,
  previousCountLabel,
  showGuardianChip,
  providerLabel,
  listLabels,
} from '../src/features/guardian-applications/utils/application-status.ts';
import { reviewFailure } from '../src/features/guardian-applications/utils/application-error.ts';

test('페이지는 1부터 시작하고 잘못된 번호는 1로 복원한다', () => {
  for (const value of [undefined, ['2'], '', '0', '-2', '2.1', '03', 'abc', '9007199254740992'])
    assert.equal(parseApplicationPage(value), 1);
  assert.equal(parseApplicationPage('12'), 12);
});
test('신청 ID는 양의 int4 범위만 허용한다', () => {
  for (const value of ['', '0', '-1', '01', '2.2', '3e1', '2147483648'])
    assert.equal(parseApplicationId(value), null);
  assert.equal(parseApplicationId('2147483647'), 2147483647);
});
test('상세와 목록에는 같은 페이지, A3에는 신청자 ID를 전달한다', () => {
  assert.equal(
    applicationDetailUrl(31, { page: 2, status: 'PENDING' }),
    '/guardian-applications/31?page=2',
  );
  assert.equal(applicationListUrl({ page: 2, status: 'PENDING' }), '/guardian-applications?page=2');
  assert.equal(applicantUrl(15), '/users/15');
});
test('이전 신청이 없으면 숨기고 있으면 건수 표시', () => {
  assert.equal(previousCountLabel(0), null);
  assert.equal(previousCountLabel(2), '2건');
});
for (const [status, label] of [
  ['PENDING', '심사 중'],
  ['APPROVED', '승인'],
  ['REJECTED', '반려'],
]) {
  test(`${status} 칩과 처리 버튼은 현재 역할과 독립적이다`, () => {
    assert.equal(statusLabel[status], label);
    for (const isAlreadyGuardian of [false, true]) {
      assert.deepEqual(applicationState({ status, isAlreadyGuardian }), {
        showActions: status === 'PENDING',
        guardianLabel: isAlreadyGuardian ? '이미 수호집사' : null,
        role: isAlreadyGuardian ? '수호집사' : '집사',
      });
    }
  });
}
const http = (status, code, message) => ({
  isAxiosError: true,
  response: { status, data: { code, message } },
});
test('신청 경합은 공통 안내로 목록 갱신', () => {
  const expected = { kind: 'conflict', message: '이미 처리되었거나 상태가 바뀐 신청이에요.' };
  assert.deepEqual(
    reviewFailure(http(409, 'APPLICATION_STATE_CHANGED', '다른 값'), 'approve'),
    expected,
  );
  assert.deepEqual(reviewFailure(http(409, 'CONFLICT', '  '), 'reject'), expected);
});
test('C 동네 경합은 서버의 409 문구를 그대로 유지', () => {
  const message = '이미 활동 동네가 있어요.';
  assert.deepEqual(reviewFailure(http(409, 'CONFLICT', message), 'approve'), {
    kind: 'conflict',
    message,
  });
});
test('401·404는 일반 실패 안내와 분리한다', () => {
  assert.deepEqual(reviewFailure(http(401), 'reject'), { kind: 'unauthorized' });
  assert.deepEqual(reviewFailure(http(404), 'approve'), { kind: 'notFound' });
});
test('400은 서버 문구를 유지한다', () => {
  assert.deepEqual(reviewFailure(http(400, 'BAD_REQUEST', '요청 오류'), 'reject'), {
    kind: 'error',
    message: '요청 오류',
  });
});
for (const [action, verb] of [
  ['approve', '승인'],
  ['reject', '반려'],
]) {
  test(`${verb} 네트워크·500 실패 시 동작별 문구`, () => {
    for (const error of [new Error(), http(500, 'INTERNAL_SERVER_ERROR', '내부 오류')]) {
      assert.deepEqual(reviewFailure(error, action), {
        kind: 'error',
        message: `${verb}하지 못했어요. 잠시 후 다시 시도해 주세요.`,
      });
    }
  });
}

test('기본값 생략, 잘못된 상태와 검색 배열 무시', () => {
  assert.equal(
    applicationListUrl(parseApplicationParams({ status: 'bad', q: ['q'], page: '-1' })),
    '/guardian-applications',
  );
  assert.equal(applicationListUrl(changeFilter('PENDING', '   ')), '/guardian-applications');
});
test('필터·검색 변경은 첫 페이지, 상세와 목록은 같은 조건으로 복귀', () => {
  const next = changeFilter('ALL', '  Cat%_ 집사  ');
  assert.equal(next.page, 1);
  const params = { ...next, page: 3 };
  const list = applicationListUrl(params);
  assert.equal(applicationDetailUrl(4, params), list.replace('?', '/4?'));
  assert.deepEqual(
    parseApplicationParams(Object.fromEntries(new URL(list, 'http://localhost').searchParams)),
    params,
  );
  assert.equal(changeFilter('REJECTED', next.q).page, 1);
  assert.equal(changeFilter('APPROVED', '👨‍👩‍👧'.repeat(41)).q, '👨‍👩‍👧'.repeat(40));
});
test('로그인 수단은 사용자 관리와 같은 문구', () => {
  assert.deepEqual(['kakao', 'naver', 'dev', null, 'etc'].map(providerLabel), [
    '카카오',
    '네이버',
    '개발용',
    '-',
    'etc',
  ]);
});
test('심사 중일 때만 이미 수호집사 칩을 표시한다', () => {
  for (const status of Object.keys(statusLabel)) {
    assert.equal(showGuardianChip({ status, isAlreadyGuardian: true }), status === 'PENDING');
    assert.equal(showGuardianChip({ status, isAlreadyGuardian: false }), false);
  }
});
test('검색 결과 없음과 상태별 정렬 안내', () => {
  assert.equal(listLabels({ status: 'PENDING' }).empty, '심사 중인 승급 신청이 없어요.');
  assert.equal(
    listLabels({ status: 'PENDING', q: '집사' }).empty,
    '조건에 맞는 승급 신청이 없어요.',
  );
  for (const status of ['APPROVED', 'REJECTED', 'ALL']) {
    const labels = listLabels({ status });
    assert.equal(labels.empty, '조건에 맞는 승급 신청이 없어요.');
    assert.equal(
      labels.order,
      status === 'ALL' ? '최근 들어온 신청이 위에 있어요.' : '최근 처리한 신청이 위에 있어요.',
    );
  }
});
