// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/auth/auth.repository.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — auth.controller.ts, auth.module.ts, auth.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 7.1 어드민 로그인 `A1` · `adminAuthGuard`
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// 쿠키 httpOnly; access 30분, refresh 14일·최대 90일. 토큰에는 ID만. 우회 로그인은 운영에서 비활성화.
// POST /api/v1/auth/oauth/:provider | 가드 M | 카카오 · 네이버 로그인/가입. 14일 재가입 차단 `⓪-2`, 정지 `403`, 신규 자동 닉네임, `returnTo`(위저드 Step 0만)
// POST /api/v1/auth/refresh | 가드 M | refresh 쿠키 → 서명 · 90일 상한 · `status = ACTIVE` 확인 → 새 쿠키 2개. 정지면 `403 USER_SUSPENDED`(쿠키 유지), 그 밖의 실패 `401` + 쿠키 삭제
// POST /api/v1/auth/logout | 가드 M, A | 쿠키 2개 삭제 + 이 브라우저 웹 푸시 구독 삭제
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { type Tx } from '../common/transaction/transaction.types.js';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUserById(userId: number) {
    return this.prisma.db.orm.public.User.first({ id: userId });
  }

  findUserBySocial(provider: string, socialId: string) {
    return this.prisma.db.orm.public.User.first({ provider, socialId });
  }

  //스키마의 WithdrawnRejoinBlock 테이블을 사용
  //now 라는 날짜 타입은 Date이다
  //where 절의 의미: 지금 시각보다 expiresAt(만기일)이 더 큰 데이터를 가져온다
  //즉, 현재 차단 처리된 데이터를 불러오는 것
  findActiveRejoinBlock(hash: string, now: Date) {
    return this.prisma.db.orm.public.WithdrawnRejoinBlock.where({ rejoinBlockHash: hash })
      .where((b) => b.expiresAt.gt(now))
      .first();
  }

  //반환값 타입이 불리언 이므로 return 에 값 비교 구문으로 써줘야된다.
  //'값이 있다' = true 형태로 써주려면 return 값 !== null; 이렇게 써준다
  async isNicknameTaken(nickname: string): Promise<boolean> {
    const user = await this.prisma.db.orm.public.User.first({ nickname });
    return user !== null;
  }

  createUser(
    tx: Tx,
    { provider, socialId, nickname }: { provider: string; socialId: string; nickname: string },
  ) {
    return tx.orm.public.User.create({ provider, socialId, nickname });
  }
}
