// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/admin/auth/auth.repository.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — auth.service.ts, database/prisma.service.ts.
// 📚 근거 — 01 §7.1(`admins` 테이블, DB 시드로만 생성).
// ══════════════════════════════════════════════════════════════
//
// 운영자(`admins`)를 읽기만 해요. 회원가입·수정이 없어서 쓰기 함수는 없어요.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class AdminAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 로그인할 때 이메일로 찾아요(없으면 null). 이메일은 UNIQUE예요. */
  findByEmail(email: string) {
    return this.prisma.db.orm.public.Admin.first({ email });
  }

  /** `GET /auth/me`용으로 id로 찾아요(없으면 null). */
  findById(id: number) {
    return this.prisma.db.orm.public.Admin.first({ id });
  }
}
