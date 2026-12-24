// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/users/users.service.ts
// 🔨 상태: 구현 (26-12-19)
// 🔗 협력 및 연결 — users.controller.ts, users.module.ts, users.repository.ts, users.scheduler.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//    관련 정책 절: 5.2 `users` — 회원
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 탈퇴 익명화 및 14일 재가입 차단; 다른 담당의 삭제 함수 호출. Cron ③은 매일 03:00 KST.
// DELETE /api/v1/users/me | 가드 M, A, S | 탈퇴 (익명화 · 14일 해시 · B · C · D · E 함수 호출)
//   (2026-12-24 논의) 프로필 사진 파기 시 이전·미제출 업로드 포함을 위해 afterCommit에서 `private/profile/${userId}/` prefix 일괄 삭제(`deleteByPrefix`) 권장.
// GET /api/v1/me | 가드 M, A, S | 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// PATCH /api/v1/me/profile | 가드 M, A, S | 닉네임 2~10자 · 사진. 중복 · 금칙어 → `MY6`
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 승급됐으면 true, 바뀐 행이 없으면 false(오류 코드는 호출한 쪽이 정함) | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ERROR_CODE, toKst } from '@gilnyang/shared';
import { ImageUrlService } from '../uploads/image-url.service.js';
import { UsersRepository } from './users.repository.js';
import type { GetMeResponseDto } from './dto/get-me.dto.js';
import { Tx } from '../common/transaction/transaction.types.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly userRepository: UsersRepository,
    private readonly imageUrlService: ImageUrlService,
  ) {}

  async getMe(userId: number): Promise<GetMeResponseDto> {
    //user 정보를 조회하기, 없으면 404 에러
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('사용자를 찾을 수 없습니다.');
    }
    // 프로필 이미지 주소 만들기
    // - DB의 user.profileImageUrl에는 주소가 아니라 비공개 S3 '키'가 들어 있다.
    // - 키가 있으면 sign()으로 5분 동안 열리는 서명 URL로 바꾼다. (비동기라 await 필요)
    // - 키가 없으면(사진 미등록) null. 프론트가 기본 이미지(🐱)를 보여 준다.
    // - 서명 URL은 5분 뒤 만료되므로 DB에 저장하지 않고 요청마다 새로 만든다.
    const profileImageUrl = user.profileImageUrl
      ? await this.imageUrlService.sign(user.profileImageUrl)
      : null;

    //승급 신청의 상태를 조회
    const application = await this.userRepository.findLatestApplication(userId);

    //DTO 의 응답값에 맞게 application 안에서 속성을 뽑아오기
    return {
      id: user.id,
      nickname: user.nickname ?? '',
      profileImageUrl,
      provider: user.provider ?? '',
      role: user.role,
      status: user.status,
      latestApplication: application
        ? { status: application.status, createdAt: toKst(application.createdAt).format() }
        : null,
    };
  }

  // 수호집사로 승급해요. 승급이 됐으면 true, 바뀐 행이 없으면(이미 수호집사거나 없는 사용자) false예요.
  // 이 함수는 "승급이 됐는가"라는 사실만 알려 줘요. 그게 오류인지, 오류라면 어떤 code·status를 쓸지는
  // 부른 담당(D·E)이 반환값을 보고 정해요. 그래서 반환값을 반드시 확인해야 해요.
  // 예) if (!(await usersService.promote(tx, userId, 'EVIDENCE'))) throw new ConflictException({ code: ... })
  async promote(tx: Tx, userId: number, type: 'INVITE_CODE' | 'EVIDENCE'): Promise<boolean> {
    const promotedCount = await this.userRepository.promote(tx, userId, type);
    return promotedCount > 0;
  }

  async nextCatalogNo(tx: Tx, userId: number): Promise<number> {
    const [issued] = await this.userRepository.increaseNextCatalogNo(tx, userId);
    if (!issued) {
      throw new NotFoundException('사용자 정보를 찾을 수 없어요.');
    }

    return issued.nextCatalogNo - 1;
  }

  async incrementInviteIssued(tx: Tx, userId: number): Promise<number> {
    const [issued] = await this.userRepository.incrementInviteIssued(tx, userId);
    if (!issued) {
      throw new NotFoundException('사용자 정보를 찾을 수 없어요.');
    }

    return issued.inviteCodeIssuedCount;
  }

  //suspend, unsuspend 함수 동작(Update) 후 바뀐 행이 없을 경우에 그 이유를 이 함수에서 처리함
  //바뀐 행이 없는 경우 1) 사용자 없는 경우, 2) 이미 탈퇴한 유저일 때
  //각각 suspend, unsuspend 함수에서 update 전에 유저 상태를 조회할 경우 '읽음' 후에 다른 요청이 들어오는 동시성 문제가 발생할 수 있음
  //따라서 동작 먼저 수행 -> 결과게 따른 원인을 처리하는 함수를 한 곳에서 실행 이 동시성 문제를 해결
  private async assertNotWithdrawn(tx: Tx, userId: number): Promise<void> {
    const result = await this.userRepository.findByIdInTx(tx, userId);
    if (!result) {
      throw new NotFoundException('사용자 정보를 찾을 수 없어요.');
    }

    if (result.status === 'WITHDRAWN') {
      throw new ConflictException({
        code: ERROR_CODE.ALREADY_WITHDRAWN,
        message: '이미 탈퇴한 계정이에요.',
      });
    }
  }

  async suspend(tx: Tx, userId: number): Promise<void> {
    const result = await this.userRepository.suspend(tx, userId);
    if (result >= 1) {
      return;
    }
    return await this.assertNotWithdrawn(tx, userId);
  }

  async unsuspend(tx: Tx, userId: number): Promise<void> {
    const result = await this.userRepository.unsuspend(tx, userId);
    if (result >= 1) {
      return;
    }
    return await this.assertNotWithdrawn(tx, userId);
  }
}
