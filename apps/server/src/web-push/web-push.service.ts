// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 비즈니스 정책
// 📍 이 파일: apps/server/src/web-push/web-push.service.ts
// 🔨 상태: 구현(2026-12-30), 단위 테스트 확인 / 실제 DB 확인 전(미검증)
// 🔗 협력 및 연결 — web-push.controller.ts, web-push.module.ts, web-push.repository.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// endpoint UPSERT; 로그아웃 시 해당 브라우저 구독 삭제.
// POST /api/v1/me/push-subscriptions | 가드 M, A, S | 웹 푸시 구독 (`endpoint` UPSERT)
// DELETE /api/v1/me/push-subscriptions | 가드 M, A | 구독 삭제
// PATCH /api/v1/me/push-setting | 가드 M, A, S | 알림 받기 켜기 · 끄기
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `afterCommit(tx, fn)` | 커밋 후 실행 등록 | — | 전원
// `NotificationService.notify(...)` | 알림함 저장 (+ 웹 푸시) | — | 전원
// `NotificationService.sendNoticePush(...)` | 공지 웹 푸시만 | — | E `A4`
// `UserService.promote(tx, userId, type)` | 수호집사로 · `promoted_at` · `promotion_type` | 없음 | D 승급 A · D `approve`
// `UserService.nextCatalogNo(tx, userId)` | 도감 번호 원자 +1 | 없음 | B
// `UserService.incrementInviteIssued(tx, userId)` | 초대 코드 평생 발급 수 +1 (`CHECK 0..3`) | 없음 | E 초대 코드 발급
// `UserService.suspend` / `unsuspend(tx, userId)` | 정지 · 해제 | 없음 | A `A3`
//
// 🧭 이 파일이 하는 일
//   repository 함수를 "어떤 순서로, 어떤 규칙으로" 부를지 정해요. DB 문장은 repository가 맡아요.
//   1) subscribe    : 구독 저장 + push_enabled = TRUE 를 한 트랜잭션으로 (둘 다 되거나 둘 다 안 되거나)
//   2) unsubscribe  : 이 브라우저 구독 1개 삭제. 지울 게 없어도(0행) 오류 없이 성공이에요.
//   3) setEnabled   : push_enabled 만 바꿔요(구독 행은 그대로). 사용자가 없으면(0행) 404.
//   userId는 요청 body가 아니라 쿠키로 알아낸 값이에요(컨트롤러가 @ReqUser()로 넘겨요).

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { DeleteMePushRequest } from './dto/delete-me-push-subscriptions.dto.js';
import type { PostMePushRequest } from './dto/post-me-push-subscriptions.dto.js';
import { WebPushRepository } from './web-push.repository.js';

@Injectable()
export class WebPushService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: WebPushRepository,
  ) {}

  /**
   * 구독 저장 + 알림 받기 켜기. (POST /me/push-subscriptions)
   *
   * 구독 저장과 push_enabled = TRUE는 한 트랜잭션이에요. 사용자가 없어서(바뀐 행 0) 404를 던지면 저장도 같이 취소돼요.
   * transaction 앞의 await을 빼면 끝나기 전에 성공으로 응답하고 404도 밖으로 나가지 않아요.
   */
  async subscribe(userId: number, dto: PostMePushRequest): Promise<void> {
    await this.prisma.db.transaction(async (tx) => {
      await this.repository.saveSubscription(tx, userId, dto);
      const count = await this.repository.setPushEnabled(tx, userId, true);
      if (!count) {
        throw new NotFoundException('사용자를 찾을 수 없습니다.');
      }
    });
  }

  /**
   * 이 브라우저의 구독 1개 삭제. (DELETE /me/push-subscriptions)
   *
   * 지울 구독이 없어도(0행) 오류 없이 성공이에요(이미 지운 것을 또 지워도 결과가 같아요).
   * 트랜잭션은 필요 없어요(DB 문장이 하나예요).
   */
  async unsubscribe(userId: number, dto: DeleteMePushRequest): Promise<void> {
    await this.repository.deleteSubscription(userId, dto.endpoint);
  }

  /**
   * 알림 받기 켜기·끄기. (PATCH /me/push-setting)
   *
   * push_enabled만 바꾸고 구독 행은 건드리지 않아요(끄면 푸시만 멈추고, 다시 켜면 저장된 구독을 바로 써요).
   * repository.setPushEnabled가 tx를 받아서 transaction으로 감싸 불러요. 사용자가 없으면(바뀐 행 0) 404예요.
   */
  async setEnabled(userId: number, enabled: boolean): Promise<void> {
    await this.prisma.db.transaction(async (tx) => {
      const count = await this.repository.setPushEnabled(tx, userId, enabled);
      if (!count) {
        throw new NotFoundException('사용자를 찾을 수 없습니다.');
      }
    });
  }
}
