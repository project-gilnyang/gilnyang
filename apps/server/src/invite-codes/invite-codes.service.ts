// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 비즈니스 정책
// 📍 이 파일: apps/server/src/invite-codes/invite-codes.service.ts
// 🔨 상태: generate(발급 및 저장) · check(D 작성) · consume 구현. MY14·MY15 API는 MyInviteCodesService에서 연결.
// 🔗 협력 및 연결 — invite-codes.repository.ts, invite-codes.module.ts, notifications/notifications.service.ts, common/transaction/after-commit.ts
// 📚 근거 — 05 §6.8(`consume`), 00 §6.5(계약 함수 표), 01 §6.5(`INVITE_USED` 문구 · 이동), 01 §6.7, 04 §6.15(승급 A).
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 수호집사 평생 3개; A incrementInviteIssued 호출; 원자 consume; 발급자 알림 커밋 후.
// GET /api/v1/me/invite-codes | 가드 M, A, G, S | 내 코드 + 발급 수 (사용자 비공개)
// POST /api/v1/me/invite-codes | 가드 M, A, G, S | 발급 (평생 3개, A `incrementInviteIssued`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `InviteCodeService.consume(tx, code, userId)` | 코드 원자 사용 | **함수 안**: 발급자 `INVITE_USED` (수호집사 코드만) | D 승급 A
// `InviteCodeService.check(tx, code)` | 코드를 쓰지 않고 쓸 수 있는지만 확인 + 발급자 닉네임 | 없음 | D 승급 `인증하기` (2026-12-23 추가, 정책 미개정)
import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { afterCommit } from '../common/transaction/after-commit.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { NotificationService } from '../notifications/notifications.service.js';
import { generateInviteCode, type InviteCodeIssuer } from './invite-code-generator.js';
import { InviteCodesRepository } from './invite-codes.repository.js';

@Injectable()
export class InviteCodeService {
  constructor(
    private readonly inviteCodesRepository: InviteCodesRepository,
    private readonly notificationService: NotificationService,
  ) {}

  /** 발급 한도 검사는 호출부에서 같은 tx로 한다. 코드 UNIQUE 충돌만 다시 시도한다. */
  async generate(tx: Tx, issuer: InviteCodeIssuer): Promise<{ id: number; code: string }> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateInviteCode();
      const id = await this.inviteCodesRepository.tryInsert(tx, code, issuer);
      if (id !== undefined) return { id, code };
    }
    throw new InternalServerErrorException();
  }

  /**
   * 초대 코드를 **쓰지 않고** 지금 쓸 수 있는지만 확인해요. 쓸 수 있으면 `{ issuerType, issuerNickname }`, 아니면 null이에요.
   *
   * - Figma `㉘`~`㉚` · 위저드 Step 3의 `인증하기` 버튼용이에요. 실제 사용은 그다음 승급 때 `consume`으로 해요.
   * - 조건은 `consume`과 같아요(UNUSED · 수호집사 코드면 발급자가 정지 중이 아님). null은 이유를 구분하지 않아요.
   * - `issuerNickname`: 활동 중인 수호집사가 발급한 코드면 닉네임, 운영자 코드 · 탈퇴한 발급자면 null이에요.
   *   화면에 무엇을 보여 줄지는 부른 쪽(D)이 `issuerType`으로 정해요(운영자 코드는 `운영자`).
   * - 확인한 뒤 다른 사람이 먼저 쓰면 그다음 `consume`이 false예요(확인 결과를 보장하지 않아요).
   * - `code`는 `consume`처럼 정리된 값을 받아요(`normalizeInviteCode`).
   */
  async check(
    tx: Tx,
    code: string,
  ): Promise<{ issuerType: 'USER' | 'ADMIN'; issuerNickname: string | null } | null> {
    const usable = await this.inviteCodesRepository.findUsable(tx, code);
    if (!usable) return null;
    if (usable.issuerType !== 'USER' || usable.issuerUserId === null) {
      return { issuerType: 'ADMIN', issuerNickname: null };
    }

    const issuer = await this.inviteCodesRepository.findIssuerProfile(tx, usable.issuerUserId);
    const issuerNickname = issuer?.status === 'ACTIVE' && issuer.nickname ? issuer.nickname : null;
    return { issuerType: 'USER', issuerNickname };
  }

  /**
   * 초대 코드를 한 번 사용해요. 사용됐으면 true, 아니면 false예요.
   *
   * - false는 틀림 · 이미 사용 · 회수 · 발급자 정지를 **구분하지 않아요**(05 §6.8).
   *   어떤 오류(`INVALID_INVITE_CODE` 400 등)로 바꿀지는 부른 쪽(D)이 정하고 롤백해요.
   * - `code`는 정리된 값을 받아요. 앞뒤 공백 제거 · 대문자 변환 · 하이픈 넣기와 형식 검사
   *   (`INVITE_CODE.pattern`)는 부르기 전에 끝내요(05 §6.8 "프론트 · 서버 모두", 04 §6.15).
   * - 발급자가 활동 중인 수호집사면 커밋 후 `INVITE_USED` 알림을 1번 보내요.
   *   운영자 코드 · 탈퇴한 발급자면 보내지 않아요(01 §6.7). 롤백되면 보내지 않아요.
   * - 반드시 부른 쪽 트랜잭션의 바깥 `tx`를 넘겨요(`afterCommit`은 중첩 `tx`에 등록할 수 없음).
   *
   * @example
   * ```ts
   * if (!(await inviteCodeService.consume(tx, code, userId))) {
   *   throw new BadRequestException({ code: ERROR_CODE.INVALID_INVITE_CODE, message: ... });
   * }
   * ```
   */
  async consume(tx: Tx, code: string, userId: number): Promise<boolean> {
    const [used] = await this.inviteCodesRepository.consume(tx, code, userId);
    if (!used) return false;

    // 운영자 코드는 알림 없음
    if (used.issuerType !== 'USER' || used.issuerUserId === null) return true;

    // 탈퇴한 발급자는 알림 없음. 정지 중이면 위 UPDATE에서 이미 0행이에요.
    const issuer = await this.inviteCodesRepository.findIssuerStatus(tx, used.issuerUserId);
    if (issuer?.status !== 'ACTIVE') return true;

    const issuerUserId = used.issuerUserId;
    afterCommit(tx, () =>
      this.notificationService.notify({
        userId: issuerUserId,
        type: 'INVITE_USED',
        title: '🔑 초대 코드가 사용됐어요',
        // 메타 줄 이름. 정책에 값이 없어 화면 이름으로 둬요(누가 썼는지는 넣지 않음, 05 §6.8).
        targetName: '초대 코드',
        targetType: 'INVITE_CODES',
        targetId: null,
      }),
    );
    return true;
  }
}
