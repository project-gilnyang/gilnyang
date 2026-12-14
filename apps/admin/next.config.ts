// ══════════════════════════════════════════════════════════════
// 👤 담당: A — next.config.ts
// 📍 이 파일: apps/admin/next.config.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — .env.example, Dockerfile, jest.config.ts, jest.setup.ts, package.json, tsconfig.json. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// Next.js 16, next/jest, vanilla-extract, transpilePackages, same-origin rewrites. 비밀값 커밋 금지.
import path from 'node:path';
import type { NextConfig } from 'next';

// API 서버 주소: next dev(NODE_ENV=development)는 내 PC에서 띄운 서버, next build(Docker)는 compose 내부 주소
const API_ORIGIN =
  process.env.NODE_ENV === 'development' ? 'http://localhost:4000' : 'http://server:4000';

const config: NextConfig = {
  output: 'standalone',
  // 모노레포 루트에서 파일을 추적해야 packages/* 코드가 standalone에 들어가요
  outputFileTracingRoot: path.join(import.meta.dirname, '../../'),
  transpilePackages: ['@gilnyang/shared', '@gilnyang/ui', '@gilnyang/theme'], // 💡 실제 패키지 이름으로

  async rewrites() {
    return [
      // ⚠️ 이 주소는 "빌드할 때" 굳어져요. 이미지에는 항상 compose 내부 주소(server:4000)가 들어가요
      // web: /api/v1  ·  admin: /api/admin/v1 (정책의 same-origin 경로)
      { source: '/api/admin/v1/:path*', destination: `${API_ORIGIN}/api/admin/v1/:path*` },
    ];
  },
};

export default config;
