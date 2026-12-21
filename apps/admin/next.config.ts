// ══════════════════════════════════════════════════════════════
// 👤 담당: A — next.config.ts
// 📍 이 파일: apps/admin/next.config.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — .env.example, Dockerfile, package.json, tsconfig.json. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Next.js 16, vanilla-extract, transpilePackages, same-origin rewrites. 비밀값 커밋 금지.
import path from 'node:path';
import type { NextConfig } from 'next';
import { createVanillaExtractPlugin } from '@vanilla-extract/next-plugin';

// API 서버 주소: next dev(NODE_ENV=development)는 내 PC에서 띄운 서버, next build(Docker)는 compose 내부 주소
const API_ORIGIN =
  process.env.NODE_ENV === 'development' ? 'http://localhost:4000' : 'http://server:4000';

const config: NextConfig = {
  output: 'standalone',
  // 모노레포 루트에서 파일을 추적해야 packages/* 코드가 standalone에 들어가요
  outputFileTracingRoot: path.join(import.meta.dirname, '../../'),
  // 공용 패키지를 Next가 직접 변환해요. theme·ui·api·map·cat-card는 TypeScript 소스(.ts·.tsx·.css.ts)를 그대로 내보내고,
  // shared는 미리 빌드한 dist를 내보내지만 브라우저 대상에 맞게 한 번 더 변환해요.
  transpilePackages: [
    '@gilnyang/shared',
    '@gilnyang/ui',
    '@gilnyang/theme',
    '@gilnyang/api',
    '@gilnyang/map',
    '@gilnyang/cat-card',
  ],

  // next dev가 앱 폴더에 AI 에이전트용 AGENTS.md를 만들지 않게 해요(2026-12-21 팀 결정, .gitignore에도 추가).
  // agentRules는 Next 문서 안내, agentUpgrade는 업그레이드 안내 블록이에요. 둘 다 꺼야 파일이 생기지 않아요.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },

  async rewrites() {
    return [
      // ⚠️ 이 주소는 "빌드할 때" 굳어져요. 이미지에는 항상 compose 내부 주소(server:4000)가 들어가요
      // web: /api/v1  ·  admin: /api/admin/v1 (정책의 same-origin 경로)
      { source: '/api/admin/v1/:path*', destination: `${API_ORIGIN}/api/admin/v1/:path*` },
    ];
  },
};

// vanilla-extract: 앱과 공용 패키지(theme·ui)의 *.css.ts 파일을 빌드할 때 실제 CSS로 바꿔요.
// Next 16은 Turbopack으로 빌드하는데, 이 플러그인은 Turbopack 지원이 기본으로 꺼져 있어요(mode 'off').
// 'on'은 Next 버전 확인 없이 항상 Turbopack 규칙을 추가해요. 'auto'는 버전 확인에 실패하면 경고 없이 꺼져서
// 스타일이 빠진 채로 빌드가 성공할 수 있어, 우리는 Next 16 고정을 전제로 'on'을 써요.
// (옵션 이름의 unstable_는 플러그인이 붙인 이름이에요. 플러그인을 올릴 때 옵션 변경 여부를 확인해요)
const withVanillaExtract = createVanillaExtractPlugin({ unstable_turbopack: { mode: 'on' } });

export default withVanillaExtract(config);
