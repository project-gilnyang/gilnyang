// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 비즈니스 정책
// 📍 이 파일: apps/server/src/notices/notices.service.ts
// 🔨 상태: 계약 함수 removeReadsByUser 구현(2026-12-22). 공지 목록 · 상세 · 어드민 A4는 미구현.
// 🔗 협력 및 연결 — notices.repository.ts, notices.module.ts
// 📚 근거 — 05 §6.5, 00 §6.5(계약 함수 표), 01 §6.7(탈퇴 트랜잭션 순서).
//
// 권한·상태·트랜잭션 처리. 남의 테이블 쓰기는 주인 함수에 tx 전달. 알림 afterCommit.
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/v1/notices | 가드 M, A, S | 공지 목록
// GET /api/v1/notices/:id | 가드 M, A, S | 공지 상세 + 읽음 기록 (삭제면 `404`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `NoticeService.removeReadsByUser(tx, userId)` | 탈퇴자의 공지 읽음 기록 삭제 | 없음 | A 탈퇴
import { Injectable } from '@nestjs/common';

import type { Tx } from '../common/transaction/transaction.types.js';
import { NoticesRepository } from './notices.repository.js';

@Injectable()
export class NoticeService {
  constructor(private readonly noticesRepository: NoticesRepository) {}

  /**
   * 탈퇴하는 사용자의 공지 읽음 기록(`notice_reads`)을 모두 지워요. 알림은 없어요.
   * 지울 행이 없어도 오류 없이 끝나요. A의 탈퇴 트랜잭션 `tx`를 그대로 넘겨요.
   *
   * @example
   * ```ts
   * await noticeService.removeReadsByUser(tx, userId);
   * ```
   */
  async removeReadsByUser(tx: Tx, userId: number): Promise<void> {
    await this.noticesRepository.removeReadsByUser(tx, userId);
  }
}
