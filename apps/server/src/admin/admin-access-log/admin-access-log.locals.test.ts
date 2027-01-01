// 로그인 성공 운영자 id 전달 통로 시험 (D21)
// 확인 대상: setAccessLogAdminId · getAccessLogAdminId
// - 맡긴 id를 그대로 읽는지, 맡기지 않았거나 이상한 값이면 null인지
// - res.locals가 없는 가짜 응답이 와도 던지지 않는지 (접속기록 때문에 로그인이 실패하면 안 됨)

import type { Response } from 'express';
import { describe, expect, it } from 'vitest';

import {
  ACCESS_LOG_ADMIN_ID_LOCALS_KEY,
  getAccessLogAdminId,
  setAccessLogAdminId,
} from './admin-access-log.locals.js';

const fakeRes = (locals?: Record<string, unknown>) => ({ locals }) as unknown as Response;

describe('setAccessLogAdminId · getAccessLogAdminId', () => {
  it('맡긴 운영자 id를 그대로 읽는다', () => {
    const res = fakeRes({});
    setAccessLogAdminId(res, 7);
    expect(getAccessLogAdminId(res)).toBe(7);
  });

  it('맡기지 않았으면 null이다', () => {
    expect(getAccessLogAdminId(fakeRes({}))).toBeNull();
  });

  it('숫자가 아닌 값(문자열 등)은 null로 취급한다', () => {
    expect(getAccessLogAdminId(fakeRes({ [ACCESS_LOG_ADMIN_ID_LOCALS_KEY]: '7' }))).toBeNull();
    expect(getAccessLogAdminId(fakeRes({ [ACCESS_LOG_ADMIN_ID_LOCALS_KEY]: null }))).toBeNull();
  });

  it('res.locals가 없는 가짜 응답에서도 던지지 않고 값을 맡기고 읽을 수 있다', () => {
    const res = fakeRes(undefined);
    expect(() => setAccessLogAdminId(res, 3)).not.toThrow();
    expect(getAccessLogAdminId(res)).toBe(3);
  });

  it('res.locals가 없고 맡기지도 않았으면 읽어도 던지지 않고 null이다', () => {
    expect(getAccessLogAdminId(fakeRes(undefined))).toBeNull();
  });

  it('locals에 쓸 수 없는 상태여도 던지지 않는다', () => {
    const frozen = fakeRes(Object.freeze({}) as Record<string, unknown>);
    expect(() => setAccessLogAdminId(frozen, 5)).not.toThrow();
    expect(getAccessLogAdminId(frozen)).toBeNull();
  });
});
