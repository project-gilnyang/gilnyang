// 어드민 접속기록 한 줄 만들기 시험 (D21)
// 확인 대상: stripQuery · extractTargetIds · buildAccessLogEntry
// - 쿼리스트링·본문·이메일이 줄에 남지 않는지
// - 로그인은 성공(200)·실패(401)·제한(429)을 각각 구분해 기록하고, 이메일은 기록하지 않는지
// - 시각이 서버 시간대와 무관하게 KST(+09:00)로 나오는지 (TZ를 바꿔 여러 번 실행)

import { describe, expect, it } from 'vitest';

import {
  buildAccessLogEntry,
  extractTargetIds,
  stripQuery,
  type BuildAccessLogEntryInput,
} from './admin-access-log.format.js';

const LOGIN_PATH = '/api/admin/v1/auth/login';

// 기본 입력. 시험마다 필요한 값만 덮어써서 사용.
// now = 2026-12-31 05:20:05 UTC = 14:20:05 KST
const base: BuildAccessLogEntryInput = {
  now: new Date('2026-12-31T05:20:05Z'),
  adminId: 3,
  ip: '203.0.113.5',
  method: 'GET',
  originalUrl: '/api/admin/v1/users',
  status: 200,
};

describe('stripQuery', () => {
  it('쿼리스트링이 있으면 ? 뒤를 제거한다', () => {
    expect(stripQuery('/api/admin/v1/users?q=홍길동&page=2')).toBe('/api/admin/v1/users');
  });

  it('쿼리스트링이 없으면 주소를 그대로 반환한다 (마지막 글자가 잘리지 않음)', () => {
    expect(stripQuery('/api/admin/v1/users')).toBe('/api/admin/v1/users');
  });

  it('? 만 있고 값이 없어도 ? 를 제거한다', () => {
    expect(stripQuery('/api/admin/v1/users?')).toBe('/api/admin/v1/users');
  });
});

describe('extractTargetIds', () => {
  it('숫자 구간이 하나면 그 숫자를 반환한다', () => {
    expect(extractTargetIds('/api/admin/v1/users/123/suspend')).toEqual([123]);
  });

  it('숫자 구간이 둘이면 순서대로 모두 반환한다', () => {
    expect(extractTargetIds('/api/admin/v1/contents/cats/45/items/7')).toEqual([45, 7]);
  });

  it('숫자 구간이 없으면 빈 배열이다', () => {
    expect(extractTargetIds('/api/admin/v1/users')).toEqual([]);
  });

  it('숫자와 글자가 섞인 구간은 제외한다 (v1의 1도 제외)', () => {
    expect(extractTargetIds('/api/admin/v1/users/123abc/suspend')).toEqual([]);
  });

  it('빈 구간(맨 앞의 /, 연속된 //)은 0으로 들어오지 않는다', () => {
    expect(extractTargetIds('//api//admin/')).toEqual([]);
  });
});

describe('buildAccessLogEntry', () => {
  describe('로그인', () => {
    const login = { method: 'POST', originalUrl: LOGIN_PATH, adminId: null };

    it('POST 200이면 LOGIN_SUCCESS로 기록한다', () => {
      const entry = buildAccessLogEntry({ ...base, ...login, adminId: 3, status: 200 });
      expect(entry.event).toBe('LOGIN_SUCCESS');
      expect(entry.adminId).toBe(3);
    });

    it('POST 401(로그인 실패)은 LOGIN_FAILED로 기록하고 운영자 id는 null이다', () => {
      const entry = buildAccessLogEntry({ ...base, ...login, status: 401 });
      expect(entry).toMatchObject({ event: 'LOGIN_FAILED', adminId: null, status: 401 });
    });

    it('POST 429(요청 제한)는 LOGIN_BLOCKED로 기록한다', () => {
      const entry = buildAccessLogEntry({ ...base, ...login, status: 429 });
      expect(entry).toMatchObject({ event: 'LOGIN_BLOCKED', adminId: null, status: 429 });
    });

    it('POST 400(입력 검증 실패)·500은 로그인 성패가 아니므로 REQUEST로 기록한다', () => {
      expect(buildAccessLogEntry({ ...base, ...login, status: 400 }).event).toBe('REQUEST');
      expect(buildAccessLogEntry({ ...base, ...login, status: 500 }).event).toBe('REQUEST');
    });

    it('같은 주소라도 GET이면 로그인이 아니므로 REQUEST로 기록한다', () => {
      const entry = buildAccessLogEntry({ ...base, originalUrl: LOGIN_PATH, status: 401 });
      expect(entry.event).toBe('REQUEST');
    });

    it('쿼리스트링이 붙은 로그인 주소도 로그인으로 판단한다', () => {
      const entry = buildAccessLogEntry({
        ...base,
        ...login,
        originalUrl: `${LOGIN_PATH}?x=1`,
        status: 401,
      });
      expect(entry.event).toBe('LOGIN_FAILED');
      expect(entry.path).toBe(LOGIN_PATH);
    });

    // Express가 같은 로그인으로 라우팅하는 변형 주소. 일반 요청으로 분류되면 점검에서 로그인 실패가 빠짐.
    it.each([
      ['대소문자가 다른 주소', '/API/Admin/V1/Auth/Login'],
      ['끝에 /가 붙은 주소', `${LOGIN_PATH}/`],
      ['끝에 /가 여러 개 붙은 주소', `${LOGIN_PATH}//`],
      ['글자가 %인코딩된 주소', '/api/admin/v1/auth/%6Cogin'],
    ])('%s도 로그인으로 판단하고, 기록하는 주소는 요청된 그대로다', (_name, url) => {
      const entry = buildAccessLogEntry({ ...base, ...login, originalUrl: url, status: 401 });
      expect(entry.event).toBe('LOGIN_FAILED');
      expect(entry.path).toBe(url);
    });

    it('잘못된 %인코딩 주소는 오류 없이 일반 요청으로 기록한다', () => {
      const entry = buildAccessLogEntry({
        ...base,
        ...login,
        originalUrl: '/api/admin/v1/auth/login%E0%A4%A',
        status: 404,
      });
      expect(entry.event).toBe('REQUEST');
    });

    it('로그인 주소로 시작만 하는 다른 주소는 로그인이 아니다', () => {
      const entry = buildAccessLogEntry({
        ...base,
        ...login,
        originalUrl: `${LOGIN_PATH}/extra`,
        status: 401,
      });
      expect(entry.event).toBe('REQUEST');
    });
  });

  describe('일반 요청', () => {
    it('POST 204는 REQUEST로 기록하고 대상 id를 담는다', () => {
      const entry = buildAccessLogEntry({
        ...base,
        method: 'POST',
        originalUrl: '/api/admin/v1/users/5/suspend',
        status: 204,
      });
      expect(entry).toMatchObject({
        event: 'REQUEST',
        adminId: 3,
        method: 'POST',
        path: '/api/admin/v1/users/5/suspend',
        status: 204,
        targetIds: [5],
      });
    });

    it('운영자 id가 없는 거절(401)도 adminId null로 기록한다', () => {
      const entry = buildAccessLogEntry({ ...base, adminId: null, status: 401 });
      expect(entry).toMatchObject({ event: 'REQUEST', adminId: null, status: 401 });
    });

    it('없는 주소(404)도 기록한다', () => {
      const entry = buildAccessLogEntry({
        ...base,
        originalUrl: '/api/admin/v1/nothing',
        status: 404,
      });
      expect(entry).toMatchObject({ event: 'REQUEST', status: 404 });
    });

    it('IP를 구하지 못하면 unknown으로 기록한다', () => {
      expect(buildAccessLogEntry({ ...base, ip: undefined }).ip).toBe('unknown');
    });

    it('IP가 있으면 그대로 기록한다', () => {
      expect(buildAccessLogEntry(base).ip).toBe('203.0.113.5');
    });
  });

  describe('시각', () => {
    it('UTC 05:20:05를 KST 14:20:05(+09:00)로 기록한다 (서버 시간대와 무관)', () => {
      expect(buildAccessLogEntry(base).time).toBe('2026-12-31T14:20:05+09:00');
    });

    it('UTC 기준 날짜가 바뀌는 시각도 KST 날짜로 기록한다', () => {
      const entry = buildAccessLogEntry({ ...base, now: new Date('2026-12-31T15:30:00Z') });
      expect(entry.time).toBe('2027-01-01T00:30:00+09:00');
    });
  });

  describe('개인정보', () => {
    it('쿼리스트링(검색어)이 줄 어디에도 남지 않는다', () => {
      const entry = buildAccessLogEntry({
        ...base,
        originalUrl: '/api/admin/v1/users?q=비밀닉네임&page=2',
      });
      expect(entry.path).toBe('/api/admin/v1/users');
      expect(JSON.stringify(entry)).not.toContain('비밀닉네임');
      expect(JSON.stringify(entry)).not.toContain('?');
    });

    it('줄에는 정해진 항목만 있다 (body·email·cookie 항목 없음)', () => {
      const entry = buildAccessLogEntry(base);
      expect(Object.keys(entry).sort()).toEqual(
        ['adminId', 'event', 'ip', 'method', 'path', 'status', 'targetIds', 'time'].sort(),
      );
    });
  });
});
