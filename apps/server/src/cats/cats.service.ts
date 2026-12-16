// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (도감 발급 · 수정 · 조회 · 삭제 · 타 담당 계약)
// 📍 이 파일: apps/server/src/cats/cats.service.ts
// 🔨 상태: Level 2 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — cats.controller.ts, cats.repository.ts, cat-analyses.repository.ts, A(UserService·NotificationService·afterCommit), C(NeighborhoodService).
// 📚 근거 — 00 §6, 02 §5.7·§6.7~6.9·§9, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';

import { CatsRepository, PUBLIC_CAT_FILTER, type PublicCatFilter } from './cats.repository.js';
import type { DeleteCatsCatIdResponseDto } from './dto/delete-cats-catid.dto.js';
import type { GetCatsCaredQueryDto, GetCatsCaredResponseDto } from './dto/get-cats-cared.dto.js';
import type { GetCatsCatIdResponseDto } from './dto/get-cats-catid.dto.js';
import type { PatchCatsCatIdDto, PatchCatsCatIdResponseDto } from './dto/patch-cats-catid.dto.js';
import type { PostCatsDto, PostCatsResponseDto } from './dto/post-cats.dto.js';

@Injectable()
export class CatsService {
  constructor(private readonly repository: CatsRepository) {}

  /**
   * [담당 간 계약] C 지도 핀 등에서 사용하는 공개 가능 카드 Prisma where 조건.
   */
  publicFilter(): PublicCatFilter {
    return PUBLIC_CAT_FILTER;
  }

  /**
   * [담당 간 계약] 어드민 A6에서 냥이 카드 숨김/숨김 해제 처리.
   * 작성자 알림 발송은 호출 측(C A6) 책임이다.
   */
  async setHidden(tx: unknown, catId: number, hidden: boolean, adminId: number): Promise<void> {
    void [tx, catId, hidden, adminId];
    throw new NotImplementedException('CatsService.setHidden is not implemented yet');
  }

  async createCat(userId: number, dto: PostCatsDto): Promise<PostCatsResponseDto> {
    void [userId, dto];
    throw new NotImplementedException('CatsService.createCat is not implemented yet');
  }

  async updateCat(
    userId: number,
    catId: number,
    dto: PatchCatsCatIdDto,
  ): Promise<PatchCatsCatIdResponseDto> {
    void [userId, catId, dto];
    throw new NotImplementedException('CatsService.updateCat is not implemented yet');
  }

  async getCaredCats(
    userId: number,
    query: GetCatsCaredQueryDto,
  ): Promise<GetCatsCaredResponseDto> {
    void [userId, query];
    throw new NotImplementedException('CatsService.getCaredCats is not implemented yet');
  }

  async getCatDetail(viewerUserId: number | null, catId: number): Promise<GetCatsCatIdResponseDto> {
    void [viewerUserId, catId];
    throw new NotImplementedException('CatsService.getCatDetail is not implemented yet');
  }

  async deleteCat(userId: number, catId: number): Promise<DeleteCatsCatIdResponseDto> {
    void [userId, catId];
    throw new NotImplementedException('CatsService.deleteCat is not implemented yet');
  }
}
