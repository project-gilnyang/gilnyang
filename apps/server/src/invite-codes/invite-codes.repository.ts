// ══════════════════════════════════════════════════════════════
// 👤 담당: E — DB 접근
// 📍 이 파일: apps/server/src/invite-codes/invite-codes.repository.ts
// 🔨 상태: generate(발급 및 저장) · check(D 작성) · consume 구현. MY14·MY15 조회 연결.
// 🔗 협력 및 연결 — invite-codes.service.ts, invite-codes.module.ts, database/prisma.service.ts
// 📚 근거 — 05 §6.8(`consume`), 00 §6.5(남의 테이블은 읽기만), 01 §6.7(탈퇴한 발급자 코드).
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// 수호집사 평생 3개; A incrementInviteIssued 호출; 원자 consume; 발급자 알림 커밋 후.
// GET /api/v1/me/invite-codes | 가드 M, A, G, S | 내 코드 + 발급 수 (사용자 비공개)
// POST /api/v1/me/invite-codes | 가드 M, A, G, S | 발급 (평생 3개, A `incrementInviteIssued`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `InviteCodeService.consume(tx, code, userId)` | 코드 원자 사용 | **함수 안**: 발급자 `INVITE_USED` (수호집사 코드만) | D 승급 A
import { Injectable } from '@nestjs/common';

import type { Tx } from '../common/transaction/transaction.types.js';
import type { InviteCodeIssuer } from './invite-code-generator.js';

@Injectable()
export class InviteCodesRepository {
  issuedCount(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId }).select('inviteCodeIssuedCount').first();
  }

  async listMine(tx: Tx, userId: number) {
    return await tx.orm.public.InviteCode.where({ issuerType: 'USER', issuerUserId: userId })
      .select('code', 'status', 'createdAt')
      .orderBy([(c) => c.createdAt.asc(), (c) => c.id.asc()])
      .all();
  }

  issuedAt(tx: Tx, id: number) {
    return tx.orm.public.InviteCode.where({ id }).select('createdAt').first();
  }

  async tryInsert(tx: Tx, code: string, issuer: InviteCodeIssuer) {
    const insert =
      issuer.issuerType === 'ADMIN'
        ? tx.raw.sql`
        INSERT INTO invite_codes (code, issuer_type, issuer_admin_id, memo)
        VALUES (${code}, 'ADMIN', ${issuer.adminId}, NULLIF(${issuer.memo ?? ''}::text, ''))
        ON CONFLICT (code) DO NOTHING RETURNING id
      `
        : tx.raw.sql`
        INSERT INTO invite_codes (code, issuer_type, issuer_user_id)
        VALUES (${code}, 'USER', ${issuer.userId})
        ON CONFLICT (code) DO NOTHING RETURNING id
      `;
    const plan = insert.returnsRow({ id: 'pg/int4@1' }).build();
    const [row] = await tx.query(plan);
    return row?.id;
  }

  /**
   * 코드 1개를 USED로 바꾸는 한 문장 UPDATE예요. 바뀐 행의 발급 정보를 돌려줘요(0행이면 빈 배열).
   * - `status = 'UNUSED'`인 코드만 바꿔요. 동시에 두 명이 같은 코드를 쓰면 PostgreSQL이 행을 잠그고
   *   나중 요청은 바뀐 행(USED)으로 조건을 다시 확인하므로 한 명만 성공해요.
   * - 발급자 사용자가 정지(SUSPENDED) 중인 코드는 바꾸지 않아요(05 §6.8, 정지가 풀리면 다시 사용 가능).
   *   운영자 코드는 발급자 사용자가 없고, 탈퇴한 발급자는 WITHDRAWN이라 이 조건에 걸리지 않아요.
   * - `code`는 UNIQUE라 바뀌는 행은 많아야 1개예요.
   */
  async consume(tx: Tx, code: string, userId: number) {
    return await tx.orm.public.InviteCode.where({ code, status: 'UNUSED' })
      .where((c) => c.issuerUser.none((u) => u.status.eq('SUSPENDED')))
      .select('issuerType', 'issuerUserId')
      .updateAll({ status: 'USED', usedByUserId: userId, usedAt: new Date() });
  }

  /**
   * `consume`과 **같은 조건**(UNUSED · 수호집사 코드면 발급자가 정지 중이 아님)으로 코드 1개를 읽기만 해요.
   * 바꾸지 않아요. 없으면 null이에요. (check용, 2026-12-23 D 추가)
   * ⚠️ consume의 WHERE를 바꾸면 여기도 같이 바꿔야 확인 결과와 실제 사용 결과가 어긋나지 않아요.
   */
  findUsable(tx: Tx, code: string) {
    return tx.orm.public.InviteCode.where({ code, status: 'UNUSED' })
      .where((c) => c.issuerUser.none((u) => u.status.eq('SUSPENDED')))
      .select('issuerType', 'issuerUserId')
      .first();
  }

  /** 발급자 닉네임과 상태를 읽어요(A의 users는 읽기만, 00 §6.5). 없으면 null이에요. (check용) */
  findIssuerProfile(tx: Tx, issuerUserId: number) {
    return tx.orm.public.User.where({ id: issuerUserId }).select('nickname', 'status').first();
  }

  /** 발급자 상태를 같은 트랜잭션에서 읽어요(A의 users는 읽기만, 00 §6.5). 없으면 null이에요. */
  findIssuerStatus(tx: Tx, issuerUserId: number) {
    return tx.orm.public.User.where({ id: issuerUserId }).select('status').first();
  }
}
