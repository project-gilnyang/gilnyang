// ══════════════════════════════════════════════════════════════
// 👤 담당: 공통 — server 테스트 설정 (Vitest)
// 📍 이 파일: apps/server/vitest.config.ts
// 🔨 상태: 단위 테스트 실행 설정 (2026-12-16) — DB가 필요한 통합 테스트 설정은 후속.
// ══════════════════════════════════════════════════════════════
//
// 실행: pnpm --filter @gilnyang/server test   (루트 pnpm test는 turbo로 모든 workspace를 실행)
// 테스트 파일: 코드 옆에 <이름>.test.ts로 둬요. 예) care-logs/care-logs.service.test.ts
// 버전은 packages/shared와 같게 맞춰요 (vitest 5.1.2 · vite 8.4.2).

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    exclude: [
      'node_modules/**',
      'dist/**',
      // B의 테스트 3개는 Vitest가 아니라 Node 내장 node:test로 작성돼 있어요.
      // Vitest로 읽으면 "테스트가 없다"는 실패가 나서 일단 제외해요.
      // TODO(B): 팀 테스트 도구(Vitest, 정책 07)로 옮기면 해당 줄을 지워요.
      'src/uploads/uploads.service.test.ts',
      'src/cat-analyses/ai-pipeline.adapters.test.ts',
      'src/cat-analyses/cutout-normalizer.service.test.ts',
    ],
  },
});
