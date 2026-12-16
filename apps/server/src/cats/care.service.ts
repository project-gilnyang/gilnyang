// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (안부 챙기기 · 탈퇴 시 정리 계약)
// 📍 이 파일: apps/server/src/cats/care.service.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.repository.ts, A(회원 탈퇴 트랜잭션).
// 📚 근거 — 00 §6, 02 §6.10·§9, ERD §6.3.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';

import { CatsRepository } from './cats.repository.js';
import type { DeleteCatsCatIdCareResponseDto } from './dto/delete-cats-catid-care.dto.js';
import type { PostCatsCatIdCareResponseDto } from './dto/post-cats-catid-care.dto.js';

@Injectable()
export class CareService {
  constructor(private readonly repository: CatsRepository) {}

  /**
   * [담당 간 계약] A 회원 탈퇴 트랜잭션 안에서 호출.
   * 탈퇴자가 남의 카드에 누른 cat_cares를 삭제하고 해당 카드들의 care_count를 -1 차감한다.
   */
  async removeAllByUser(tx: unknown, userId: number): Promise<void> {
    void [tx, userId];
    throw new NotImplementedException('CareService.removeAllByUser is not implemented yet');
  }

  async addCare(userId: number, catId: number): Promise<PostCatsCatIdCareResponseDto> {
    void [userId, catId];
    throw new NotImplementedException('CareService.addCare is not implemented yet');
  }

  async removeCare(userId: number, catId: number): Promise<DeleteCatsCatIdCareResponseDto> {
    void [userId, catId];
    throw new NotImplementedException('CareService.removeCare is not implemented yet');
  }
}
