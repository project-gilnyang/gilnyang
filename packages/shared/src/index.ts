// ══════════════════════════════════════════════════════════════
// 👤 담당: E — src/index.ts
// 📍 이 파일: packages/shared/src/index.ts
// 🔨 상태: 정책 상수·오류 코드·countGraphemes·dayjs KST를 내보냄(2026-12-15).
// 🔗 협력 및 연결 — 호출하는 모듈 및 담당 정책의 협업 계약 확인. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 05 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 브라우저·Node 순수 함수; KST dayjs utc/timezone/isoWeek, 월요일 시작; 오류 코드 목록은 제안 X2.
// server(Node, nodenext)가 dist를 바로 실행하므로 상대 경로에 .js 확장자를 붙인다.
export * from './constants/coats.constants.js';
export * from './constants/maintenance.constants.js';
export * from './constants/policy.constants.js';
export * from './errors/error-codes.js';
export * from './utils/char-limit.js';
export * from './utils/count-graphemes.js';
export * from './utils/date.js';
export * from './utils/forbidden-nicknames.js';
export * from './utils/invite-code.js';
export * from './utils/maintenance-time.js';
