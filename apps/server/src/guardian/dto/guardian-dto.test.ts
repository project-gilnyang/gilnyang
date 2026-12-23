// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 API 요청 DTO 검사 테스트
// 📍 이 파일: apps/server/src/guardian/dto/guardian-dto.test.ts
// 🔨 상태: 구현(2026-12-23) — 전역 검증 파이프로 DTO 형식 규칙을 확인해요.
// ══════════════════════════════════════════════════════════════
//
// 동네 1~2곳 · 중복 동네 · 법정동 코드 10자리 · 소개 20~200자(이모지 1자) · 사진 키 1~5개 · 키 모양은 이 DTO가 맡아요.
// "내가 올린 키인지"와 코드 형식(INVALID_INVITE_CODE)은 서비스가 맡아요(guardian.service.api.test.ts).

import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { PostGuardianApplicationsDto } from './post-guardian-applications.dto.js';
import { PostGuardianInviteCodesCheckDto } from './post-guardian-invite-codes-check.dto.js';
import { PostGuardianPromoteByCodeDto } from './post-guardian-promote-by-code.dto.js';

const pipe = createValidationPipe();

function validate(metatype: new () => unknown, body: unknown): Promise<unknown> {
  return pipe.transform(body, { type: 'body', metatype });
}

const YEONNAM = {
  regionCode: '1144012400',
  regionName: '마포구 연남동',
  lat: 37.5635,
  lng: 126.9235,
};
const SEONGSU = {
  regionCode: '1120011400',
  regionName: '성동구 성수동1가',
  lat: 37.54,
  lng: 127.05,
};
const key = (n: number) => `private/evidence/42/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3${n}.webp`;

describe('PostGuardianPromoteByCodeDto', () => {
  const ok = { code: 'GN-5JRV-3MKC', neighborhoods: [YEONNAM] };

  it('동네 1곳 · 2곳은 통과하고 동네는 클래스로 바뀐다', async () => {
    await expect(validate(PostGuardianPromoteByCodeDto, ok)).resolves.toBeInstanceOf(
      PostGuardianPromoteByCodeDto,
    );
    await expect(
      validate(PostGuardianPromoteByCodeDto, { ...ok, neighborhoods: [YEONNAM, SEONGSU] }),
    ).resolves.toBeDefined();
  });

  it('형식이 틀린 코드도 DTO는 통과시킨다 (서비스가 400 INVALID_INVITE_CODE 한 가지로 답함)', async () => {
    await expect(
      validate(PostGuardianPromoteByCodeDto, { ...ok, code: 'abc' }),
    ).resolves.toBeDefined();
  });

  it.each([
    ['동네 0곳', { ...ok, neighborhoods: [] }],
    [
      '동네 3곳',
      { ...ok, neighborhoods: [YEONNAM, SEONGSU, { ...YEONNAM, regionCode: '1144012500' }] },
    ],
    ['같은 동네 두 번', { ...ok, neighborhoods: [YEONNAM, YEONNAM] }],
    ['위도 범위 밖', { ...ok, neighborhoods: [{ ...YEONNAM, lat: 91 }] }],
    ['좌표가 문자열', { ...ok, neighborhoods: [{ ...YEONNAM, lng: '126.9' }] }],
    ['동네 이름 없음', { ...ok, neighborhoods: [{ ...YEONNAM, regionName: '' }] }],
    ['법정동 코드가 9자리', { ...ok, neighborhoods: [{ ...YEONNAM, regionCode: '114401240' }] }],
    ['법정동 코드에 글자', { ...ok, neighborhoods: [{ ...YEONNAM, regionCode: '11440124AB' }] }],
    ['법정동 코드가 숫자 타입', { ...ok, neighborhoods: [{ ...YEONNAM, regionCode: 1144012400 }] }],
    ['코드 없음', { neighborhoods: [YEONNAM] }],
    ['모르는 필드', { ...ok, role: 'GUARDIAN_BUTLER' }],
  ])('%s면 400', async (_name, body) => {
    await expect(validate(PostGuardianPromoteByCodeDto, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('PostGuardianInviteCodesCheckDto', () => {
  it('문자열 코드는 통과, 없으면 400', async () => {
    await expect(
      validate(PostGuardianInviteCodesCheckDto, { code: '5jrv3mkc' }),
    ).resolves.toBeDefined();
    await expect(validate(PostGuardianInviteCodesCheckDto, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('PostGuardianApplicationsDto', () => {
  const ok = { intro: '가'.repeat(20), imageKeys: [key(1)], neighborhoods: [YEONNAM] };

  it('소개 20자 · 사진 1장 · 동네 1곳은 통과한다', async () => {
    await expect(validate(PostGuardianApplicationsDto, ok)).resolves.toBeInstanceOf(
      PostGuardianApplicationsDto,
    );
  });

  it('이모지 포함 200자 · 사진 5장 · 동네 2곳은 통과한다', async () => {
    const body = {
      intro: '🐈‍⬛'.repeat(200),
      imageKeys: [1, 2, 3, 4, 5].map(key),
      neighborhoods: [YEONNAM, SEONGSU],
    };
    await expect(validate(PostGuardianApplicationsDto, body)).resolves.toBeDefined();
  });

  it.each([
    ['소개 19자', { ...ok, intro: '가'.repeat(19) }],
    ['소개 201자', { ...ok, intro: '가'.repeat(201) }],
    ['사진 0장', { ...ok, imageKeys: [] }],
    ['사진 6장', { ...ok, imageKeys: [1, 2, 3, 4, 5, 6].map(key) }],
    ['같은 사진 두 번', { ...ok, imageKeys: [key(1), key(1)] }],
    [
      '증빙이 아닌 키(밥자리)',
      { ...ok, imageKeys: ['private/spot/42/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e31.webp'] },
    ],
    ['주소 모양 키', { ...ok, imageKeys: ['https://example.com/a.webp'] }],
    ['경로를 거슬러 오르는 키', { ...ok, imageKeys: ['private/evidence/42/../7/a.webp'] }],
    ['동네 0곳', { ...ok, neighborhoods: [] }],
    ['같은 동네 두 번', { ...ok, neighborhoods: [YEONNAM, YEONNAM] }],
  ])('%s면 400', async (_name, body) => {
    await expect(validate(PostGuardianApplicationsDto, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
