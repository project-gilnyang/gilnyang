// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/utils/date.ts
// 📍 이 파일: packages/shared/src/utils/date.ts
// 🔨 상태: 작성(2026-12-15). 테스트: date.test.ts (Vitest).
// 🔗 협력 및 연결 — 모든 담당의 "오늘"·자정·14일·급식 HH:MM·달력 계산. 시간대 값은 constants/policy.constants.ts의 SERVICE_TIME_ZONE.
// 📚 근거 — 00 §5.3, 01, 03, 04(오늘·자정·월요일 시작), 05 §6.1, 07 §3(dayjs + utc·timezone·isoWeek + ko).
//
// 한국 시간(KST) 기준 날짜 계산을 위한 dayjs 설정.
// 서버는 시각을 UTC로 저장하지만, "오늘"·"자정"·"14일 뒤"·달력은 모두 한국 시간으로 계산한다 (00 §5.3).
//
// ⚠️ 약속: dayjs는 `'dayjs'`가 아니라 반드시 `@gilnyang/shared`에서 가져온다.
//     import { dayjs, todayKst } from '@gilnyang/shared';
//   아래 플러그인 등록은 이 파일을 불러왔을 때만 적용된다. 'dayjs'를 직접 불러오면
//   tz()·isoWeek가 없는 dayjs를 쓰게 될 수 있다.
//
// ⚠️ 함정: `dayjs.tz.setDefault()`는 `dayjs.tz()`에만 적용된다.
//   그냥 `dayjs()`는 실행하는 곳의 시간대를 쓴다(서버 컨테이너 = UTC, 브라우저 = 사용자 기기 시간).
//   그래서 "오늘"·"지금"은 아래 nowKst()·todayKst()로, 그 밖의 계산은 dayjs.tz(…)·toKst(…)로 한다.
//   ❌ new Date().toISOString().slice(0, 10)  → UTC 날짜라 한국 오전 9시 전에는 어제가 나온다
//   ✅ todayKst()
//
// 달력은 모두 월요일 시작이다(00 §5.3). 주 단위 계산은 'week' 대신 'isoWeek'를 쓴다.
//   nowKst().startOf('isoWeek')   // 이번 주 월요일 00:00 (KST)
// 플러그인 타입(.tz()·'isoWeek' 등)을 빌드된 타입 파일(dist/*.d.ts)에도 남긴다.
// 이 줄이 없으면 shared를 쓰는 앱에서 startOf('isoWeek')·.tz()가 타입 오류가 난다(실행은 정상).
/// <reference types="dayjs/plugin/utc" resolution-mode="require" preserve="true" />
/// <reference types="dayjs/plugin/timezone" resolution-mode="require" preserve="true" />
/// <reference types="dayjs/plugin/isoWeek" resolution-mode="require" preserve="true" />
import dayjs from 'dayjs';
import 'dayjs/locale/ko.js';
import isoWeek from 'dayjs/plugin/isoWeek.js';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';

import { SERVICE_TIME_ZONE } from '../constants/policy.constants.js';

// timezone 플러그인은 utc 플러그인이 먼저 등록되어 있어야 한다.
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isoWeek);
dayjs.locale('ko'); // 요일·월 이름을 한국어로(format('ddd') → '월')
dayjs.tz.setDefault(SERVICE_TIME_ZONE);

/** 플러그인(utc·timezone·isoWeek)과 ko 언어가 설정된 dayjs */
export { dayjs };
export type { Dayjs, ConfigType } from 'dayjs';

/** 지금 시각(KST) */
export function nowKst(): dayjs.Dayjs {
  return dayjs().tz(SERVICE_TIME_ZONE);
}

/** 오늘 날짜(KST) 'YYYY-MM-DD'. DB의 DATE 컬럼(care_date·target_date 등)과 같은 모양 */
export function todayKst(): string {
  return nowKst().format('YYYY-MM-DD');
}

/**
 * 주어진 시각을 KST로 바꾼다. Date·ISO 문자열·타임스탬프를 받는다.
 * 예: toKst('2026-12-15T15:30:00Z').format('YYYY-MM-DD HH:mm') === '2026-12-16 00:30'
 */
export function toKst(value: dayjs.ConfigType): dayjs.Dayjs {
  return dayjs(value).tz(SERVICE_TIME_ZONE);
}
