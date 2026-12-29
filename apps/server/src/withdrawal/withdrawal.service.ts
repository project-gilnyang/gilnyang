// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 회원 탈퇴 (DELETE /users/me)
// 📍 이 파일: apps/server/src/withdrawal/withdrawal.service.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — withdrawal.controller.ts, withdrawal.repository.ts,
//    B CareService · C SpotService · NeighborhoodService · D SosService · GuardianApplicationService · E NoticeService,
//    B S3StorageService(프로필 사진 삭제), auth/rejoin-block-hash.ts
// 📚 근거 — 01 §6.7(탈퇴 순서·표), §3.7(남의 테이블은 함수 호출), 00 §6.5(탈퇴 전용 module)
//
// 한 트랜잭션 안에서 이 순서로 처리해요. 순서가 중요한 이유:
//   · users 익명화를 가장 먼저 해야 NotificationService가 탈퇴자에게 알림을 저장하지 않아요
//     (알림 저장이 사용자 행을 잠그고 WITHDRAWN이면 저장하지 않음).
//   · notifications 삭제는 가장 마지막이에요.
// 커밋된 뒤에만 프로필 사진 파일을 S3에서 지워요(롤백이면 지우지 않아요).
// ══════════════════════════════════════════════════════════════

import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODE, ERROR_DEFINITIONS, PERIOD_DAYS } from '@gilnyang/shared';
import { createRejoinBlockHash } from '../auth/rejoin-block-hash.js';
import { CareService } from '../cats/care.service.js';
import { afterCommit } from '../common/transaction/after-commit.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import type { Env } from '../config/env.validation.js';
import { PrismaService } from '../database/prisma.service.js';
import { SosService } from '../feeding-sos/feeding-sos.service.js';
import { SpotService } from '../feeding-spots/feeding-spots.service.js';
import { GuardianApplicationService } from '../guardian/guardian.service.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import { NoticeService } from '../notices/notices.service.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import { WithdrawalRepository } from './withdrawal.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class WithdrawalService {
  private readonly logger = new Logger(WithdrawalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: WithdrawalRepository,
    private readonly config: ConfigService<Env, true>,
    private readonly careService: CareService,
    private readonly spotService: SpotService,
    private readonly sosService: SosService,
    private readonly noticeService: NoticeService,
    private readonly neighborhoodService: NeighborhoodService,
    private readonly guardianService: GuardianApplicationService,
    private readonly s3Storage: S3StorageService,
  ) {}

  async withdraw(userId: number): Promise<void> {
    const salt = this.config.get('WITHDRAWAL_HASH_SALT', { infer: true });

    //트랜잭션 열기
    await this.prisma.db.transaction(async (tx: Tx) => {
      // 1) 내 행을 잠그고 상태 확인. 익명화하면 소셜 정보가 사라지므로 해시에 쓸 값을 먼저 읽어 둬요.
      const user = await this.repository.lockUser(tx, userId);
      if (!user) throw new NotFoundException();
      if (user.status === 'WITHDRAWN') throw this.#alreadyWithdrawn();
      if (user.status === 'SUSPENDED') {
        throw new ForbiddenException({ code: ERROR_CODE.USER_SUSPENDED });
      }

      // 2) users 익명화 (가장 먼저)
      const changed = await this.repository.anonymize(tx, userId);
      if (changed === 0) throw this.#alreadyWithdrawn();

      // 3) 재가입 차단 해시 저장 (14일). 원래 소셜 계정 ID는 저장하지 않아요.
      if (user.provider && user.socialId) {
        const hash = createRejoinBlockHash(user.provider, user.socialId, salt);
        const expiresAt = new Date(Date.now() + PERIOD_DAYS.rejoinBlockAfterWithdrawal * DAY_MS);
        await this.repository.saveRejoinBlock(tx, hash, expiresAt);
      }

      // 4) 다른 담당의 정리 함수 (같은 tx로 호출, 정책 01 §6.7 순서)
      await this.careService.removeAllByUser(tx, userId); // B: 내가 누른 안부 챙기기 삭제 + 카드별 수 -1
      await this.spotService.softDeleteAllByAuthor(tx, userId); // C: 내 밥자리 소프트 삭제 (D 함수로 SOS 마감·오늘 기록 정리)
      await this.sosService.reopenByAcceptor(tx, userId); // D: 내가 수락한 SOS를 OPEN으로
      await this.noticeService.removeReadsByUser(tx, userId); // E: 공지 읽음 기록 삭제
      await this.neighborhoodService.removeAllByUser(tx, userId); // C: 활동 동네 삭제
      await this.guardianService.removeAllByUser(tx, userId); // D: 승급 신청 삭제 (증빙 사진은 D가 커밋 뒤 삭제)

      // 5) A 소유: 알림·웹 푸시 구독 삭제 (가장 마지막)
      await this.repository.removeNotifications(tx, userId);
      await this.repository.removePushSubscriptions(tx, userId);

      // 6) 커밋 뒤에만 프로필 사진 파일 삭제
      afterCommit(tx, () => this.#removeProfilePhotos(userId, user.profileImageUrl));
    });
  }

  #alreadyWithdrawn(): ConflictException {
    return new ConflictException({
      code: ERROR_CODE.ALREADY_WITHDRAWN,
      message: ERROR_DEFINITIONS.ALREADY_WITHDRAWN.message,
    });
  }

  // 지금 쓰던 사진 1개를 먼저 지우고, 내 프로필 폴더(private/profile/{id}/)도 한 번 더 정리해요.
  // 폴더 정리는 "올리기만 하고 저장하지 않은 사진" 같은 남은 파일을 지우려는 거예요(s3:ListBucket 권한 필요).
  // 둘 다 서로 독립이고, 실패해도 탈퇴는 이미 끝났으니 로그만 남겨요.
  async #removeProfilePhotos(userId: number, currentKey: string | null): Promise<void> {
    const prefix = `private/profile/${userId}/`;

    if (currentKey?.startsWith(prefix)) {
      //currentKey에 해당하는 파일 1개를 찾아 삭제
      try {
        const failed = await this.s3Storage.deleteObjects('private', [currentKey]);
        if (failed.length > 0) {
          this.logger.warn(`탈퇴자 프로필 사진을 S3에서 지우지 못했어요: user=${userId}`);
        }
      } catch (error) {
        this.logger.warn(`탈퇴자 프로필 사진 삭제 실패: user=${userId}, ${String(error)}`);
      }
    }

    //prefix에 해당하는 경로의 폴더 째로 삭제
    try {
      const failed = await this.s3Storage.deleteByPrefix('private', prefix);
      if (failed.length > 0) {
        this.logger.warn(
          `탈퇴자 프로필 폴더에서 ${failed.length}개를 지우지 못했어요: user=${userId}`,
        );
      }
    } catch (error) {
      // 보통 s3:ListBucket 권한이 없을 때예요.
      this.logger.warn(`탈퇴자 프로필 폴더 정리 실패: user=${userId}, ${String(error)}`);
    }
  }
}
