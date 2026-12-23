// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 초대 코드 입력 정리 (승급 위저드 · 승급 A 화면과 서버 승급 API가 같은 규칙을 쓰려고 shared에 둠)
// 📍 이 파일: packages/shared/src/utils/invite-code.ts
// 🔨 상태: 작성(2026-12-23). 테스트: invite-code.test.ts (Vitest).
// 🔗 협력 및 연결 — constants/policy.constants.ts(INVITE_CODE.pattern), apps/server guardian(승급 API)
// 📚 근거 — 05 §6.8 · 04 §6.15 입력 정리(✅ 2026-12-17, "프론트 · 서버 모두")
//
// 순서: 앞뒤 공백 제거 → 대문자 → 하이픈 없이 8자면 `GN-XXXX-XXXX`로 → 형식 검사.
// 정책에 없는 다른 모양(가운데 공백, `XXXX-XXXX` 등)은 따로 고치지 않고 형식 검사에서 떨어뜨려요.
import { INVITE_CODE } from '../constants/policy.constants.js';

const BARE_CODE = /^[A-Z0-9]{8}$/;

/**
 * 사용자가 입력한 초대 코드를 정리해요. 정리한 뒤에도 형식(`GN-XXXX-XXXX`)이 아니면 `null`이에요.
 *
 * @example
 * normalizeInviteCode(' gn-5jrv-3mkc ') // 'GN-5JRV-3MKC'
 * normalizeInviteCode('5jrv3mkc')       // 'GN-5JRV-3MKC'
 * normalizeInviteCode('5JRV')           // null
 */
export function normalizeInviteCode(input: string): string | null {
  let code = input.trim().toUpperCase();
  if (BARE_CODE.test(code)) {
    code = `GN-${code.slice(0, 4)}-${code.slice(4)}`;
  }
  return INVITE_CODE.pattern.test(code) ? code : null;
}
