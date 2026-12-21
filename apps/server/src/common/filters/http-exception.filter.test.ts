// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공통 오류 응답 필터 단위 테스트
// 📍 이 파일: apps/server/src/common/filters/http-exception.filter.test.ts
// 🔨 상태: toErrorResponse·AllExceptionsFilter 시험(2026-12-20) — 06 §1.3·01 §3.3 기준.
// ══════════════════════════════════════════════════════════════
//
// 서버·DB 없이 "오류를 어떤 모양으로 바꾸는가"만 시험해요.
// 실제 요청으로 본 응답은 서버를 켜 curl로 따로 확인해요.

import {
  type ArgumentsHost,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ERROR_CODE } from '@gilnyang/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  AllExceptionsFilter,
  INTERNAL_ERROR_CODE,
  INTERNAL_ERROR_MESSAGE,
  VALIDATION_FAILED_CODE,
  VALIDATION_FAILED_MESSAGE,
  toErrorResponse,
} from './http-exception.filter.js';

describe('toErrorResponse — 이미 { code, message }로 던진 오류', () => {
  it('상태와 code·message를 그대로 통과시켜요', () => {
    const exception = new ConflictException({
      code: ERROR_CODE.STATE_CHANGED,
      message: '상태가 바뀌었어요. 다시 확인해 주세요.',
    });

    expect(toErrorResponse(exception)).toEqual({
      status: 409,
      body: { code: 'STATE_CHANGED', message: '상태가 바뀌었어요. 다시 확인해 주세요.' },
    });
  });

  it('code 외의 추가 필드(점검 503의 startAt·endAt)도 그대로 둬요', () => {
    const exception = new ServiceUnavailableException({
      code: 'MAINTENANCE',
      message: '점검 중이에요.',
      startAt: '2026-12-21T01:00:00+09:00',
      endAt: '2026-12-21T03:00:00+09:00',
    });

    const { status, body } = toErrorResponse(exception);

    expect(status).toBe(503);
    expect(body).toEqual({
      code: 'MAINTENANCE',
      message: '점검 중이에요.',
      startAt: '2026-12-21T01:00:00+09:00',
      endAt: '2026-12-21T03:00:00+09:00',
    });
  });

  it('Nest가 붙이는 statusCode·error는 응답에서 빼요', () => {
    const exception = new ConflictException({
      statusCode: 409,
      error: 'Conflict',
      code: 'STATE_CHANGED',
      message: '상태가 바뀌었어요.',
    });

    expect(toErrorResponse(exception).body).toEqual({
      code: 'STATE_CHANGED',
      message: '상태가 바뀌었어요.',
    });
  });

  it('code는 있는데 message가 없으면 상태 기본 문구를 채워요', () => {
    const exception = new ConflictException({ code: 'STATE_CHANGED' });

    expect(toErrorResponse(exception).body).toEqual({
      code: 'STATE_CHANGED',
      message: '상태가 바뀌었어요. 다시 확인해 주세요.',
    });
  });
});

describe('toErrorResponse — code가 없는 오류는 기본 code를 채워요', () => {
  it('문구를 직접 쓴 404는 그 문구를 살리고 code만 채워요', () => {
    const exception = new NotFoundException('사용자를 찾을 수 없습니다.');

    expect(toErrorResponse(exception)).toEqual({
      status: 404,
      body: { code: 'NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
    });
  });

  it.each([
    ['401', () => new UnauthorizedException(), 401, 'UNAUTHORIZED', '로그인이 필요해요.'],
    ['403', () => new ForbiddenException(), 403, 'FORBIDDEN', '접근할 수 없어요.'],
    ['404', () => new NotFoundException(), 404, 'NOT_FOUND', '요청한 내용을 찾을 수 없어요.'],
    [
      '409',
      () => new ConflictException(),
      409,
      'CONFLICT',
      '상태가 바뀌었어요. 다시 확인해 주세요.',
    ],
  ])('문구 없이 던진 %s는 한국어 기본 문구를 써요', (_name, make, status, code, message) => {
    expect(toErrorResponse(make())).toEqual({ status, body: { code, message } });
  });

  it('없는 주소("Cannot GET /x")의 영어 문구는 한국어 기본 문구로 바꿔요', () => {
    const exception = new NotFoundException('Cannot GET /api/v1/nothing');

    expect(toErrorResponse(exception).body).toEqual({
      code: 'NOT_FOUND',
      message: '요청한 내용을 찾을 수 없어요.',
    });
  });

  it('요청 제한(429)의 영어 문구는 한국어 기본 문구로 바꿔요', () => {
    const exception = new HttpException('ThrottlerException: Too Many Requests', 429);

    expect(toErrorResponse(exception)).toEqual({
      status: 429,
      body: {
        code: 'TOO_MANY_REQUESTS',
        message: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
      },
    });
  });

  it('문자열로 던진 오류도 같은 모양으로 바꿔요', () => {
    const exception = new HttpException('이미 처리된 요청이에요.', 409);

    expect(toErrorResponse(exception)).toEqual({
      status: 409,
      body: { code: 'CONFLICT', message: '이미 처리된 요청이에요.' },
    });
  });
});

describe('toErrorResponse — 검증 실패', () => {
  it('영어 문장 배열은 VALIDATION_FAILED와 고정 한국어 문구로 바꾸고 원문은 errors에 담아요', () => {
    const messages = ['role must be one of the following values: BUTLER, GUARDIAN_BUTLER'];
    const exception = new BadRequestException(messages);

    expect(toErrorResponse(exception)).toEqual({
      status: 400,
      body: {
        code: VALIDATION_FAILED_CODE,
        message: VALIDATION_FAILED_MESSAGE,
        errors: messages,
      },
    });
  });

  it('code를 직접 넣은 400은 검증 실패로 취급하지 않고 그대로 통과시켜요', () => {
    const exception = new BadRequestException({
      code: ERROR_CODE.INVITE_LIMIT_REACHED,
      message: '더 이상 발급할 수 없어요.',
    });

    expect(toErrorResponse(exception).body).toEqual({
      code: 'INVITE_LIMIT_REACHED',
      message: '더 이상 발급할 수 없어요.',
    });
  });
});

describe('toErrorResponse — 5xx와 예상 못 한 오류', () => {
  it('HttpException이 아닌 오류는 500 고정 문구로 내려주고 원인 문구를 숨겨요', () => {
    const exception = new Error('password authentication failed for user "gilnyang"');

    const { status, body } = toErrorResponse(exception);

    expect(status).toBe(500);
    expect(body).toEqual({ code: INTERNAL_ERROR_CODE, message: INTERNAL_ERROR_MESSAGE });
    expect(JSON.stringify(body)).not.toContain('password');
  });

  it('Error가 아닌 값을 던져도 500으로 내려줘요', () => {
    expect(toErrorResponse('boom').status).toBe(500);
    expect(toErrorResponse(undefined).status).toBe(500);
  });

  it('code 없는 5xx HttpException도 던진 문구를 숨기고 고정 문구를 써요', () => {
    const exception = new InternalServerErrorException('DB 연결 문자열이 틀렸어요');

    expect(toErrorResponse(exception)).toEqual({
      status: 500,
      body: { code: INTERNAL_ERROR_CODE, message: INTERNAL_ERROR_MESSAGE },
    });
  });
});

/** 필터에 넘길 가짜 요청·응답·실행 환경 */
function makeHost(overrides: { headersSent?: boolean } = {}) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const response = { status, headersSent: overrides.headersSent ?? false };
  const request = { method: 'GET', originalUrl: '/api/v1/me?code=secret-oauth-code' };
  const host = {
    switchToHttp: () => ({ getResponse: () => response, getRequest: () => request }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('변환한 상태와 본문을 응답으로 내보내요', () => {
    const { host, status, json } = makeHost();

    new AllExceptionsFilter().catch(new NotFoundException('없어요.'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({ code: 'NOT_FOUND', message: '없어요.' });
  });

  it('4xx는 서버 오류 로그를 남기지 않아요', () => {
    const errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host } = makeHost();

    new AllExceptionsFilter().catch(new UnauthorizedException(), host);

    expect(errorLog).not.toHaveBeenCalled();
  });

  it('예상 못 한 오류는 500으로 내려주고, 원인은 로그에만 남기며 주소의 쿼리는 빼요', () => {
    const errorLog = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, status, json } = makeHost();

    new AllExceptionsFilter().catch(new Error('DB 연결 실패'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      code: INTERNAL_ERROR_CODE,
      message: INTERNAL_ERROR_MESSAGE,
    });
    expect(errorLog).toHaveBeenCalledTimes(1);
    const [logMessage, stack] = errorLog.mock.calls[0] as [string, string];
    expect(logMessage).toBe('GET /api/v1/me → 500');
    expect(logMessage).not.toContain('secret-oauth-code');
    expect(stack).toContain('DB 연결 실패');
  });

  it('이미 응답을 보내기 시작했으면 다시 쓰지 않아요', () => {
    const { host, status } = makeHost({ headersSent: true });

    new AllExceptionsFilter().catch(new NotFoundException(), host);

    expect(status).not.toHaveBeenCalled();
  });
});
