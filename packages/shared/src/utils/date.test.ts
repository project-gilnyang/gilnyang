// ══════════════════════════════════════════════════════════════
// 👤 담당: E — KST 날짜 설정 테스트 (Vitest)
// 📍 이 파일: packages/shared/src/utils/date.test.ts
// 📚 근거 — 00 §5.3(서버 UTC, 계산은 항상 Asia/Seoul, 달력 월요일 시작), 04(자정 = 대상일 24:00 KST), 05 §13.
//
// vi.setSystemTime으로 "지금"을 원하는 시각으로 고정해 자정 경계를 바로 시험한다.
// 실제 컴퓨터 시간대와 상관없이 같은 결과가 나와야 한다(서버 컨테이너는 UTC, 브라우저는 사용자 기기 시간).
import { afterEach, describe, expect, it, vi } from 'vitest';

import { dayjs, nowKst, todayKst, toKst } from './date.js';

/** "지금"을 주어진 UTC 시각으로 고정한다 */
function setNow(isoUtc: string): void {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(isoUtc));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('todayKst — 자정 경계', () => {
  it('KST 23:59:59에는 아직 그날이다', () => {
    setNow('2026-12-15T14:59:59Z'); // = 2026-12-15 23:59:59 KST
    expect(todayKst()).toBe('2026-12-15');
  });

  it('KST 00:00:00이 되면 다음 날이다', () => {
    setNow('2026-12-15T15:00:00Z'); // = 2026-12-16 00:00:00 KST
    expect(todayKst()).toBe('2026-12-16');
  });

  it('UTC 날짜를 쓰면 틀린다 (정책이 경고한 실수와 비교)', () => {
    setNow('2026-12-15T16:00:00Z'); // = 2026-12-16 01:00 KST
    expect(new Date().toISOString().slice(0, 10)).toBe('2026-12-15'); // ❌ 어제
    expect(todayKst()).toBe('2026-12-16'); // ✅
  });

  it('연말 자정에 해가 바뀐다', () => {
    setNow('2026-12-31T15:00:00Z'); // = 2027-01-01 00:00 KST
    expect(todayKst()).toBe('2027-01-01');
  });

  it('nowKst()와 todayKst()가 같은 날을 가리킨다', () => {
    setNow('2026-12-15T15:30:00Z');
    expect(nowKst().format('YYYY-MM-DD HH:mm')).toBe('2026-12-16 00:30');
    expect(todayKst()).toBe(nowKst().format('YYYY-MM-DD'));
  });
});

describe('toKst', () => {
  it('UTC 시각을 KST로 바꾼다', () => {
    expect(toKst('2026-12-15T15:30:00Z').format('YYYY-MM-DD HH:mm')).toBe('2026-12-16 00:30');
    expect(toKst('2026-12-15T14:59:00Z').format('YYYY-MM-DD')).toBe('2026-12-15');
  });
});

describe('달력 — 월요일 시작 (isoWeek)', () => {
  it.each([
    ['수요일', '2026-12-16T03:00:00Z'],
    ['일요일', '2026-12-20T03:00:00Z'],
    ['월요일', '2026-12-14T03:00:00Z'],
  ])('%s이 속한 주의 시작은 월요일', (_name, isoUtc) => {
    expect(toKst(isoUtc).startOf('isoWeek').format('YYYY-MM-DD ddd')).toBe('2026-12-14 월');
  });

  it('일요일 KST 자정 직후는 다음 주로 넘어간다', () => {
    // 2026-12-20(일) 15:00Z = 2026-12-21(월) 00:00 KST
    expect(toKst('2026-12-20T15:00:00Z').startOf('isoWeek').format('YYYY-MM-DD')).toBe(
      '2026-12-21',
    );
  });
});

describe('dayjs 기본 설정', () => {
  it('요일을 한국어로 쓴다 (ko)', () => {
    expect(toKst('2026-12-15T03:00:00Z').format('dddd')).toBe('화요일');
  });

  it('dayjs.tz()의 기본 시간대는 Asia/Seoul이다', () => {
    expect(dayjs.tz('2026-12-15 00:00').toISOString()).toBe('2026-12-14T15:00:00.000Z');
  });
});
