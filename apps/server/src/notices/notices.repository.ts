// ══════════════════════════════════════════════════════════════
// 👤 담당: E — DB 접근
// 📍 이 파일: apps/server/src/notices/notices.repository.ts
// 🔨 상태: 계약 함수 removeReadsByUser용 쿼리 구현(2026-12-22). 공지 목록 · 상세 · 읽음 기록은 미구현.
// 🔗 협력 및 연결 — notices.service.ts, notices.module.ts, database/prisma.service.ts
// 📚 근거 — 05 §6.5(공지 읽음), 00 §6.5(계약 함수 표), 01 §6.7(탈퇴), ERD notice_reads.
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/v1/notices | 가드 M, A, S | 공지 목록
// GET /api/v1/notices/:id | 가드 M, A, S | 공지 상세 + 읽음 기록 (삭제면 `404`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `NoticeService.removeReadsByUser(tx, userId)` | 탈퇴자의 공지 읽음 기록 삭제 | 없음 | A 탈퇴
import { Injectable } from '@nestjs/common';

import type { Tx } from '../common/transaction/transaction.types.js';

@Injectable()
export class NoticesRepository {
  /** 그 사용자의 공지 읽음 기록을 모두 물리 삭제하고 지운 행 수를 돌려줘요. */
  removeReadsByUser(tx: Tx, userId: number) {
    return tx.orm.public.NoticeRead.where({ userId }).deleteAndCount();
  }
}
