// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 공통 code/message 오류 응답
// 📍 이 파일: apps/server/src/common/filters/http-exception.filter.ts
// 🔨 상태: 구현(2026-12-20) — 06 §1.3·01 §3.3 기준. main.ts에서 전역 등록.
// 🔗 협력 및 연결 — main.ts(`app.useGlobalFilters`), 모든 담당의 throw(HttpException).
// 📚 근거 — 00 §5.2, 06 §1.3, 01 §3.3, packages/shared/src/errors/error-codes.ts.
//
// 목적: 어떤 오류든 응답 본문을 항상 `{ code, message, ... }` 모양으로 통일한다.
//
// 규칙
// - 이미 `{ code, message }`로 던진 오류(각 담당의 ConflictException 등)는 그대로 통과한다.
//   `code` 외에 담긴 추가 필드(예: 점검 503의 startAt·endAt)도 그대로 둔다. Nest가 붙이는 statusCode·error는 뺀다.
// - code가 없는 오류(404·401·가드 403 등)는 상태 코드별 기본 code와 한국어 기본 문구를 채운다.
//   (정책은 이 오류들을 "code 없이 상태 코드만"이라 하지만 본문은 "항상 code 포함"이라 해서, 기본 code를 채우기로 했다.
//    사용자 결정, 정책 미개정.) 프론트는 이 기본 code가 아니라 HTTP 상태로 분기한다.
// - 검증 실패(DTO)는 영어 문장 배열이 오므로 `code: VALIDATION_FAILED`, 고정 한국어 문구, 원문은 `errors`에 담는다.
// - 예상 못 한 오류와 code 없는 5xx는 내용을 숨기고 고정 문구만 내려준다. 자세한 내용은 서버 로그에만 남긴다.

import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/** 오류 응답 본문. code·message는 항상 있고, 상황에 따라 추가 필드가 붙는다. */
export type ErrorBody = { code: string; message: string; [extra: string]: unknown };

/** code가 없는 오류에 채우는 상태 코드별 기본 code */
const DEFAULT_CODE: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

/** 상태 코드별 한국어 기본 문구 (직접 문구를 넣지 않고 던진 오류에 쓴다) */
const DEFAULT_MESSAGE: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: '요청 내용을 확인해 주세요.',
  [HttpStatus.UNAUTHORIZED]: '로그인이 필요해요.',
  [HttpStatus.FORBIDDEN]: '접근할 수 없어요.',
  [HttpStatus.NOT_FOUND]: '요청한 내용을 찾을 수 없어요.',
  [HttpStatus.CONFLICT]: '상태가 바뀌었어요. 다시 확인해 주세요.',
  [HttpStatus.TOO_MANY_REQUESTS]: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
  [HttpStatus.SERVICE_UNAVAILABLE]: '서비스를 일시적으로 사용할 수 없어요.',
};

export const VALIDATION_FAILED_CODE = 'VALIDATION_FAILED';
export const VALIDATION_FAILED_MESSAGE = '입력값을 확인해 주세요.';
export const INTERNAL_ERROR_CODE = 'INTERNAL_SERVER_ERROR';
export const INTERNAL_ERROR_MESSAGE = '일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요.';

/** Nest가 문구 없이 던질 때 채우는 영어 기본 문구 (문구를 직접 쓴 오류와 구분하는 데 쓴다) */
const NEST_DEFAULT_MESSAGES = new Set([
  'Bad Request',
  'Unauthorized',
  'Forbidden',
  'Not Found',
  'Conflict',
  'Too Many Requests',
  'Service Unavailable',
  'Internal Server Error',
]);

function defaultCode(status: number): string {
  return DEFAULT_CODE[status] ?? (status >= 500 ? INTERNAL_ERROR_CODE : DEFAULT_CODE[400]);
}

function defaultMessage(status: number): string {
  return DEFAULT_MESSAGE[status] ?? (status >= 500 ? INTERNAL_ERROR_MESSAGE : DEFAULT_MESSAGE[400]);
}

/** Nest가 알아서 채운 영어 문구(`Not Found`, `Cannot GET /x`, `ThrottlerException: ...`)인지 */
function isNestDefaultMessage(message: string): boolean {
  return (
    NEST_DEFAULT_MESSAGES.has(message) ||
    /^Cannot (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) /.test(message) ||
    message.startsWith('ThrottlerException')
  );
}

/**
 * 오류를 `{ status, body }`로 바꾼다. DB·응답에 닿지 않는 순수 함수라서 따로 시험한다.
 * - HttpException: 위 규칙대로 정리
 * - 그 밖의 오류(DB 오류·코드 버그 등): 500, 내용은 숨김
 */
export function toErrorResponse(exception: unknown): { status: number; body: ErrorBody } {
  if (!(exception instanceof HttpException)) {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { code: INTERNAL_ERROR_CODE, message: INTERNAL_ERROR_MESSAGE },
    };
  }

  const status = exception.getStatus();
  const response = exception.getResponse();

  // 문자열로 던진 경우: new HttpException('문구', 404)
  if (typeof response === 'string') {
    return { status, body: fromMessage(status, response) };
  }

  // Nest가 자동으로 붙이는 statusCode·error는 응답에서 뺀다(상태는 HTTP 상태 줄에 이미 있다).
  const rest = Object.fromEntries(
    Object.entries(response as Record<string, unknown>).filter(
      ([key]) => key !== 'statusCode' && key !== 'error',
    ),
  );

  // 각 담당이 { code, message }로 던진 경우: 그대로 통과(추가 필드 포함)
  if (typeof rest.code === 'string') {
    const message = typeof rest.message === 'string' ? rest.message : defaultMessage(status);
    return { status, body: { ...rest, code: rest.code, message } };
  }

  // 검증 실패: ValidationPipe가 영어 문장 배열을 보낸다
  if (Array.isArray(rest.message)) {
    return {
      status,
      body: {
        code: VALIDATION_FAILED_CODE,
        message: VALIDATION_FAILED_MESSAGE,
        errors: rest.message,
      },
    };
  }

  return {
    status,
    body: fromMessage(status, typeof rest.message === 'string' ? rest.message : ''),
  };
}

/** code 없이 문구만 있는 오류: 5xx와 Nest 기본 영어 문구는 기본값으로 바꾼다 */
function fromMessage(status: number, message: string): ErrorBody {
  const useDefault = status >= 500 || message === '' || isNestDefaultMessage(message);
  return {
    code: defaultCode(status),
    message: useDefault ? defaultMessage(status) : message,
  };
}

/** 모든 오류를 잡아 `{ code, message, ... }`로 내려주는 전역 필터 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const { status, body } = toErrorResponse(exception);

    // 5xx는 원인을 서버 로그에만 남긴다. 주소의 쿼리(?code=…)에는 인증 값이 있을 수 있어 빼고 기록한다.
    if (status >= 500) {
      const path = (request.originalUrl ?? request.url ?? '').split('?')[0];
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${request.method} ${path} → ${status}`, stack);
    }

    if (response.headersSent) {
      return;
    }
    response.status(status).json(body);
  }
}
