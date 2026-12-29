// ══════════════════════════════════════════════════════════════
// 👤 담당: A — DB 접근
// 📍 이 파일: apps/server/src/users/users.repository.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — users.controller.ts, users.module.ts, users.scheduler.ts, users.service.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 5.2 `users` — 회원
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// 탈퇴 익명화 및 14일 재가입 차단; 다른 담당의 삭제 함수 호출. Cron ③은 매일 03:00 KST.
// DELETE /api/v1/users/me | 가드 M, A, S | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출)
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// PATCH /api/v1/me/profile | 가드 M, A, S | 닉네임 2~10자 · 사진. 중복 · 금칙어 → `MY6`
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
import { Tx } from '../common/transaction/transaction.types.js';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  // 사용자 1건. 없으면 null
  findById(userId: number) {
    return this.prisma.db.orm.public.User.first({ id: userId });
  }

  // 가장 최근 승급 신청 1건. 없으면 null
  // D의 서비스를 주입하지 않고 테이블을 직접 읽어요(정책 00 §6.5).
  findLatestApplication(userId: number) {
    return this.prisma.db.orm.public.GuardianApplication.where({ userId })
      .orderBy((a) => a.createdAt.desc())
      .first();
  }

  //promote 함수 작성, 승급한 데이터 행의 개수를 반환
  async promote(tx: Tx, userId: number, type: 'INVITE_CODE' | 'EVIDENCE') {
    return tx.orm.public.User.where({ id: userId, role: 'BUTLER' }).updateAndCount({
      role: 'GUARDIAN_BUTLER',
      promotedAt: new Date(),
      promotionType: type,
    });
  }

  //nextCatalogNo 함수 작성 -> 도감 번호 반환하는 역할
  //User 행에서 바뀐 nextCatalogNo(배열)을 반환
  async increaseNextCatalogNo(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId })
      .select('nextCatalogNo') //바뀐 뒤의 nextCatalogNo 값을 선택
      .updateAll((u, { fns }) => ({
        nextCatalogNo: fns.raw`${u.nextCatalogNo} + 1`.returns('pg/int4@1'),
        //fns.raw는 DB에서 "현재 값 + 1"을 직접 계산시키는 부분
        //이유 -> 여러개의 동시 작업이 들어왔을때 서버에서 처리하면 동일한 값을 가질 수 있기때문에
        //DB에서 여러개 작업을 행 별로 하나씩 처리해서 중복값을 방지할 수 있다.
        //.returns('pg/int4@1') -> DB의 컬럼이 담고 있는 값의 타입을 의미한다
        //여기서 pg/int4@1가 DB 컬럼 타입과 동일하다 라는 의미, int4 = INTEGER를 의미
      }));
  }

  //incrementInviteIssued 함수 작성 -> 수호집사의 초대 코드 개수 결정 역할
  async incrementInviteIssued(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId })
      .select('inviteCodeIssuedCount')
      .updateAll((u, { fns }) => ({
        inviteCodeIssuedCount: fns.raw`${u.inviteCodeIssuedCount} + 1`.returns('pg/int2@1'),
        //여기서 int2 = SMALLINT를 의미
        //유저별 초대코드 개수 제한은 DB 제약으로 직접 처리한다.
        //또 DB에서 계산하는 방식이기 때문에 DB 제약만으로 가능하다
      }));
  }

  //정지: 활성(ACTIVE) 사용자를 SUSPENDED로 바꾸기
  async suspend(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId, status: 'ACTIVE' }).updateAndCount({
      status: 'SUSPENDED',
      suspendedAt: new Date(),
    });
  }

  //정지 해제: SUSPENDED 사용자를 ACTIVE로 바꾸기
  async unsuspend(tx: Tx, userId: number) {
    return tx.orm.public.User.where({ id: userId, status: 'SUSPENDED' }).updateAndCount({
      status: 'ACTIVE',
      suspendedAt: null,
    });
  }

  // 프로필 변경 전에 현재 값(예전 사진 키)을 읽으면서 그 행을 트랜잭션이 끝날 때까지 잠가요(FOR NO KEY UPDATE).
  // 같은 사람의 프로필 변경 요청이 동시에 와도 "예전 사진"을 한 번씩만, 순서대로 읽게 하려는 거예요.
  async lockProfile(tx: Tx, userId: number) {
    return (
      tx.orm.public.User.where({ id: userId })
        .select('id', 'status', 'profileImageUrl')
        //forNoKeyUpdate: 트랜잭션이 끝날 때 까지 행의 쓰기 잠금을 적용
        //: forupdate() 도 있는데 이거는 강한 행잠금이어서 다른 테이블에서 users 테이블을 변경하려는 요청까지
        //  막아버린다 따라서 그보다 약한 행잠금인 forNoKeyUpdate를 사용
        .forNoKeyUpdate()
        .first()
    );
  }

  // 프로필 변경: 값이 있는 칸만 바꿔요. 닉네임이 UNIQUE에 걸리면 DB 오류를 그대로 던져요(서비스가 변환).
  async updateProfile(
    tx: Tx,
    userId: number,
    data: { nickname?: string; profileImageUrl?: string | null },
  ) {
    return tx.orm.public.User.where({ id: userId }).updateAndCount(data);
  }

  async findByIdInTx(tx: Tx, userId: number) {
    return tx.orm.public.User.first({ id: userId });
  }

  // Cron ③: 14일이 지난(만료된) 재가입 차단 기록을 지우고 지운 개수를 돌려줘요.
  //'14일이 지났다': WithdrawnRejoinBlock 테이블의 expiresAt 컬럼이 지금 날짜보다 작은 것(lte: less than)
  //반환값: 실행된 행 개수 반환 ->  다른 메서드와 동일하게 행 개수를 반환
  async removeExpiredRejoinBlocks(now: Date): Promise<number> {
    return this.prisma.db.orm.public.WithdrawnRejoinBlock.where((b) =>
      b.expiresAt.lte(now),
    ).deleteAndCount();
  }
}
