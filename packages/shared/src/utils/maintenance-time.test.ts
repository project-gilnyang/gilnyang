// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 점검 시간 표시 문구 테스트 (Vitest)
// 📍 이 파일: packages/shared/src/utils/maintenance-time.test.ts
// 📚 근거 — 01 §6.8, Figma `㊽-1`(`12월 3일 (목) 02:00 ~ 05:00`)
//
// 실제 컴퓨터 시간대와 상관없이 같은 결과가 나와야 한다(서버는 UTC, 브라우저는 사용자 기기 시간).
import { describe, expect, it } from 'vitest';

import {
  formatMaintenancePeriod,
  isoToKstInputValue,
  kstInputValueToIso,
} from './maintenance-time.js';

describe('formatMaintenancePeriod', () => {
  it('같은 날이면 종료는 시간만 보여 준다 (Figma 예시)', () => {
    expect(formatMaintenancePeriod('2026-12-03T02:00:00+09:00', '2026-12-03T05:00:00+09:00')).toBe(
      '12월 3일 (목) 02:00 ~ 05:00',
    );
  });

  it('날짜가 다르면 종료에도 날짜를 붙인다', () => {
    expect(formatMaintenancePeriod('2026-12-03T22:00:00+09:00', '2026-12-04T02:00:00+09:00')).toBe(
      '12월 3일 (목) 22:00 ~ 12월 4일 (금) 02:00',
    );
  });

  it('UTC로 내려와도 한국 시간으로 바꿔 보여 준다 (UTC 17:00 = KST 다음 날 02:00)', () => {
    expect(formatMaintenancePeriod('2026-12-02T17:00:00Z', '2026-12-02T20:00:00Z')).toBe(
      '12월 3일 (목) 02:00 ~ 05:00',
    );
  });

  it('자정을 넘기는 점검은 날짜가 다르다고 본다 (KST 00:00은 다음 날)', () => {
    expect(formatMaintenancePeriod('2026-12-03T23:30:00+09:00', '2026-12-04T00:00:00+09:00')).toBe(
      '12월 3일 (목) 23:30 ~ 12월 4일 (금) 00:00',
    );
  });

  it('시작이나 종료가 없으면 null (시간 상자를 보여 주지 않는다)', () => {
    expect(formatMaintenancePeriod(null, '2026-12-03T05:00:00+09:00')).toBeNull();
    expect(formatMaintenancePeriod('2026-12-03T02:00:00+09:00', null)).toBeNull();
    expect(formatMaintenancePeriod(null, null)).toBeNull();
    expect(formatMaintenancePeriod(undefined, undefined)).toBeNull();
    expect(formatMaintenancePeriod('', '')).toBeNull();
  });

  it('날짜로 읽을 수 없는 값이면 null', () => {
    expect(formatMaintenancePeriod('not-a-date', '2026-12-03T05:00:00+09:00')).toBeNull();
  });
});

describe('isoToKstInputValue / kstInputValueToIso (어드민 A5 입력칸 변환)', () => {
  it('서버 ISO 문자열을 한국 시간 입력칸 값으로 바꾼다 (UTC로 와도 한국 시간)', () => {
    expect(isoToKstInputValue('2026-12-03T02:00:00+09:00')).toBe('2026-12-03T02:00');
    expect(isoToKstInputValue('2026-12-02T17:00:00Z')).toBe('2026-12-03T02:00');
  });

  it('없거나 읽을 수 없으면 빈 문자열이다', () => {
    expect(isoToKstInputValue(null)).toBe('');
    expect(isoToKstInputValue(undefined)).toBe('');
    expect(isoToKstInputValue('')).toBe('');
    expect(isoToKstInputValue('날짜아님')).toBe('');
  });

  it('입력칸 값에 한국 시간대(+09:00)를 붙인다', () => {
    expect(kstInputValueToIso('2026-12-03T02:00')).toBe('2026-12-03T02:00:00+09:00');
    expect(kstInputValueToIso('2026-12-03T02:00:30')).toBe('2026-12-03T02:00:30+09:00');
    expect(kstInputValueToIso(' 2026-12-03T22:30 ')).toBe('2026-12-03T22:30:00+09:00');
  });

  it('비었거나 형식이 틀렸거나 없는 날짜면 null이다', () => {
    expect(kstInputValueToIso('')).toBeNull();
    expect(kstInputValueToIso('   ')).toBeNull();
    expect(kstInputValueToIso('2026-12-03')).toBeNull();
    expect(kstInputValueToIso('2026-12-03 02:00')).toBeNull();
    expect(kstInputValueToIso('2026-02-30T02:00')).toBeNull();
    expect(kstInputValueToIso('2026-12-03T25:00')).toBeNull();
  });

  it('서버로 보낸 값을 다시 받으면 같은 입력칸 값으로 돌아온다 (왕복)', () => {
    const value = '2026-12-24T22:00';
    expect(isoToKstInputValue(kstInputValueToIso(value))).toBe(value);
  });
});
