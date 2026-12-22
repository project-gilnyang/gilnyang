// ══════════════════════════════════════════════════════════════
// 👤 담당: E — NestJS DI 연결
// 📍 이 파일: apps/server/src/notices/notices.module.ts
// 🔨 상태: NoticeService(removeReadsByUser) 등록 · export(2026-12-22). 컨트롤러는 아직 없어 app.module.ts에 등록하지 않음.
// 🔗 협력 및 연결 — notices.service.ts, notices.repository.ts
// 📚 근거 — 05 §6.5, 00 §6.5(계약 함수 표 — A 탈퇴가 removeReadsByUser 호출).
//
// 쓰는 쪽(A 탈퇴 전용 module)은 imports: [NoticesModule] 후 NoticeService를 주입받아요.
// 상세 읽음 기록; 소프트 삭제; 등록 시 A sendNoticePush, 수정 시 재알림 없음.
// GET /api/v1/notices | 가드 M, A, S | 공지 목록
// GET /api/v1/notices/:id | 가드 M, A, S | 공지 상세 + 읽음 기록 (삭제면 `404`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `NoticeService.removeReadsByUser(tx, userId)` | 탈퇴자의 공지 읽음 기록 삭제 | 없음 | A 탈퇴
import { Module } from '@nestjs/common';

import { NoticesRepository } from './notices.repository.js';
import { NoticeService } from './notices.service.js';

@Module({
  providers: [NoticeService, NoticesRepository],
  exports: [NoticeService],
})
export class NoticesModule {}
