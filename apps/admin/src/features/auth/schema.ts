// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 로그인 폼 규칙(zod)
// 📍 이 파일: apps/admin/src/features/auth/schema.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — hooks/useAdminLogin.ts, @gilnyang/api/admin/zod(PostAuthLoginBody, orval 생성물)
// 📚 근거 — 07 §4.3·§7.4(기본 규칙은 orval 생성, 조건 규칙만 덧붙임 · 필수가 비면 버튼 비활성, 이유 문구 없음), 사용자 결정(2026-12-24, 이메일 형식이 틀리면 버튼 비활성)
// ══════════════════════════════════════════════════════════════
//
// 🧭 이 파일이 하는 일
//   - 서버 DTO에서 만든 `PostAuthLoginBody`(길이 상한)에 "이메일 형식"만 덧붙여요.
//   - 이 규칙은 버튼을 켤지 말지 정하는 용도예요. 서버는 형식을 따지지 않아요(틀려도 "없는 이메일"과 똑같은 401).
//     그래서 개발자도구로 이 검사를 건너뛰어도 계정이 있는지 없는지는 알 수 없어요.
//   - 비밀번호는 로그인에서 규칙(자릿수·영문·숫자)을 따지지 않고, 비어 있는지만 봐요. 규칙은 만들 때만 써요.
import { z } from 'zod';

import { PostAuthLoginBody, postAuthLoginBodyEmailMax } from '@gilnyang/api/admin/zod';

export const adminLoginSchema = PostAuthLoginBody.extend({
  // 서버도 앞뒤 공백을 지우므로 같은 순서(공백 제거 → 검사)로 맞춰요.
  email: z.string().trim().max(postAuthLoginBodyEmailMax).pipe(z.email()),
  password: PostAuthLoginBody.shape.password.min(1),
});
