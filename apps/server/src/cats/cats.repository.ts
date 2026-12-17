// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 데이터 접근 계층 (`cats`, `cat_cares`)
// 📍 이 파일: apps/server/src/cats/cats.repository.ts
// 🔨 상태: PrismaService 연동 완료 — 실 DB 통합 테스트는 별도 검증 필요.
// 🔗 협력 및 연결 — cats.service.ts, care.service.ts, database/prisma.service.ts.
// 📚 근거 — 02 §5.4·§5.7·§6.7~6.11, ERD cats · cat_cares.
// ══════════════════════════════════════════════════════════════

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { CARED_SORT, type CaredSort } from './dto/get-cats-cared.dto.js';
import type { CatAttribute, EarCutStatus } from './dto/post-cats.dto.js';

export const PUBLIC_AUTHOR_STATUSES = ['ACTIVE', 'WITHDRAWN'] as const;

/**
 * 남에게 보여도 되는 고양이 카드 공통 필터 조건 (02 §5.7).
 * - deletedAt IS NULL
 * - isHiddenByAdmin = false
 * - author.status IN ('ACTIVE', 'WITHDRAWN') (정지 계정 카드만 숨김)
 */
export const PUBLIC_CAT_FILTER = {
  deletedAt: null,
  isHiddenByAdmin: false,
  authorStatuses: PUBLIC_AUTHOR_STATUSES,
} as const;

export type PublicCatFilter = typeof PUBLIC_CAT_FILTER;

export interface CatRecord {
  id: number;
  authorId: number;
  analysisId: string | null;
  catalogNo: number;
  name: string;
  coatCode: string;
  attribute: CatAttribute;
  earCut: EarCutStatus;
  note: string | null;
  lat: number;
  lng: number;
  regionName: string;
  isRare: boolean;
  isFieldVerified: boolean;
  isEmergency: boolean;
  imageHash: string;
  cutoutImageUrl: string;
  artBgUrl: string | null;
  bodyBgUrl: string | null;
  careCount: number;
  isHiddenByAdmin: boolean;
  hiddenByAdminId: number | null;
  hiddenAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CatAuthorSummary {
  id: number;
  nickname: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
}

export interface CatWithAuthor {
  cat: CatRecord;
  author: CatAuthorSummary;
}

@Injectable()
export class CatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async setHidden(tx: Tx, catId: number, hidden: boolean, adminId: number): Promise<boolean> {
    const updatedCount = await tx.orm.public.Cat.where({ id: catId })
      .where((c) => c.deletedAt.isNull())
      .updateAndCount({
        isHiddenByAdmin: hidden,
        hiddenByAdminId: hidden ? adminId : null,
        hiddenAt: hidden ? new Date() : null,
      });
    return updatedCount > 0;
  }

  async removeAllByUser(tx: Tx, userId: number): Promise<void> {
    const cares = await tx.orm.public.CatCare.where({ userId }).all();
    if (cares.length === 0) {
      return;
    }

    await tx.orm.public.CatCare.where({ userId }).deleteAndCount();

    const uniqueCatIds = [...new Set(cares.map((care) => care.catId))];
    for (const catId of uniqueCatIds) {
      const cat = await tx.orm.public.Cat.where({ id: catId }).first();
      if (cat && cat.careCount > 0) {
        await tx.orm.public.Cat.where({ id: catId }).update({
          careCount: Math.max(0, cat.careCount - 1),
        });
      }
    }
  }

  async createCatFromAnalysis(params: {
    userId: number;
    analysisId: string;
    name: string;
    coatCode: string;
    attribute: CatAttribute;
    earCut: EarCutStatus;
    note: string | null;
    lat: number;
    lng: number;
    regionName: string;
    isEmergency: boolean;
    computeIsRare: (ctx: { isFieldVerified: boolean; hasDuplicateImageHash: boolean }) => boolean;
  }): Promise<CatRecord> {
    const now = new Date();

    return this.prisma.db.transaction(async (tx) => {
      const analysis = await tx.orm.public.CatAnalysis.where({
        id: params.analysisId,
        userId: params.userId,
      }).first();

      if (!analysis) {
        throw new NotFoundException('분석 작업을 찾을 수 없어요.');
      }
      if (analysis.status !== 'SUCCEEDED' || !analysis.cutoutImageUrl) {
        throw new BadRequestException('아직 완료되지 않은 분석 작업이에요.');
      }
      if (analysis.expiresAt.getTime() <= now.getTime()) {
        throw new BadRequestException('만료된 분석 작업이에요. 다시 분석해 주세요.');
      }

      const consumedCount = await tx.orm.public.CatAnalysis.where({
        id: params.analysisId,
        userId: params.userId,
      })
        .where((c) => c.usedAt.isNull())
        .where((c) => c.expiresAt.gt(now))
        .updateAndCount({ usedAt: now });

      if (consumedCount === 0) {
        throw new ConflictException('이미 도감에 등록된 분석 작업이에요.');
      }

      const author = await tx.orm.public.User.where({ id: params.userId }).first();
      if (!author) {
        throw new NotFoundException('사용자 정보를 찾을 수 없어요.');
      }

      const catalogNo = author.nextCatalogNo;
      await tx.orm.public.User.where({ id: params.userId }).update({
        nextCatalogNo: catalogNo + 1,
      });

      const existingSameHash = await tx.orm.public.Cat.where({
        imageHash: analysis.imageHash,
      }).first();

      const isRare = params.computeIsRare({
        isFieldVerified: analysis.isFieldVerified,
        hasDuplicateImageHash: existingSameHash !== null,
      });

      return tx.orm.public.Cat.create({
        authorId: params.userId,
        analysisId: params.analysisId,
        catalogNo,
        name: params.name,
        coatCode: params.coatCode,
        attribute: params.attribute,
        earCut: params.earCut,
        note: params.note,
        lat: params.lat,
        lng: params.lng,
        regionName: params.regionName,
        isRare,
        isFieldVerified: analysis.isFieldVerified,
        isEmergency: params.isEmergency,
        imageHash: analysis.imageHash,
        cutoutImageUrl: analysis.cutoutImageUrl,
        artBgUrl: analysis.artBgUrl,
        bodyBgUrl: analysis.bodyBgUrl,
      });
    });
  }

  async findByIdWithAuthor(catId: number): Promise<CatWithAuthor | null> {
    const cat = await this.prisma.db.orm.public.Cat.where({ id: catId }).first();
    if (!cat) {
      return null;
    }
    const author = await this.prisma.db.orm.public.User.where({ id: cat.authorId }).first();
    if (!author) {
      return null;
    }
    return {
      cat,
      author: {
        id: author.id,
        nickname: author.nickname,
        status: author.status,
      },
    };
  }

  async isCaredByUser(userId: number, catId: number): Promise<boolean> {
    const care = await this.prisma.db.orm.public.CatCare.where({ userId, catId }).first();
    return care !== null;
  }

  async updateCat(
    catId: number,
    userId: number,
    data: Partial<
      Pick<
        CatRecord,
        'name' | 'coatCode' | 'attribute' | 'earCut' | 'note' | 'lat' | 'lng' | 'regionName'
      >
    >,
  ): Promise<CatRecord | null> {
    return this.prisma.db.orm.public.Cat.where({ id: catId, authorId: userId })
      .where((c) => c.deletedAt.isNull())
      .update(data);
  }

  async softDeleteCat(catId: number, userId: number, now: Date): Promise<boolean> {
    const updatedCount = await this.prisma.db.orm.public.Cat.where({
      id: catId,
      authorId: userId,
    })
      .where((c) => c.deletedAt.isNull())
      .updateAndCount({ deletedAt: now });
    return updatedCount > 0;
  }

  async findCaredCats(
    userId: number,
    params: { sort: CaredSort; cursor?: number; limit: number },
  ): Promise<{ items: CatRecord[]; nextCursor: number | null }> {
    // 정렬 기준은 고양이 등록 순서(02 §6.15). cats.id는 등록할 때마다 1씩 늘어나므로
    // 챙긴 순서(cat_cares.id)가 아니라 cat_id로 정렬하고, 커서도 마지막 고양이 ID를 쓴다.
    const isOldest = params.sort === CARED_SORT.OLDEST;
    let query = this.prisma.db.orm.public.CatCare.where({ userId });

    if (params.cursor !== undefined) {
      const cursor = params.cursor;
      query = query.where((c) => (isOldest ? c.catId.gt(cursor) : c.catId.lt(cursor)));
    }

    const cares = await query.orderBy((c) => (isOldest ? c.catId.asc() : c.catId.desc())).all();

    const items: CatRecord[] = [];
    let lastCatId: number | null = null;
    let hasMore = false;

    for (const care of cares) {
      const detail = await this.findByIdWithAuthor(care.catId);
      if (!detail) continue;

      const { cat, author } = detail;
      const isVisibleAuthor = author.status === 'ACTIVE' || author.status === 'WITHDRAWN';
      if (cat.deletedAt !== null || !isVisibleAuthor) {
        continue;
      }

      if (items.length >= params.limit) {
        hasMore = true;
        break;
      }

      items.push(cat);
      lastCatId = care.catId;
    }

    return {
      items,
      nextCursor: hasMore ? lastCatId : null,
    };
  }

  async addCare(userId: number, catId: number): Promise<{ careCount: number; isCared: boolean }> {
    return this.prisma.db.transaction(async (tx) => {
      const cat = await tx.orm.public.Cat.where({ id: catId }).first();
      if (!cat || cat.deletedAt !== null || cat.isHiddenByAdmin) {
        throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
      }

      const author = await tx.orm.public.User.where({ id: cat.authorId }).first();
      if (!author || author.status === 'SUSPENDED') {
        throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
      }

      const existing = await tx.orm.public.CatCare.where({ userId, catId }).first();
      if (existing) {
        return { careCount: cat.careCount, isCared: true };
      }

      await tx.orm.public.CatCare.create({ userId, catId });
      const nextCareCount = cat.careCount + 1;
      await tx.orm.public.Cat.where({ id: catId }).update({ careCount: nextCareCount });

      return { careCount: nextCareCount, isCared: true };
    });
  }

  async removeCare(
    userId: number,
    catId: number,
  ): Promise<{ careCount: number; isCared: boolean }> {
    return this.prisma.db.transaction(async (tx) => {
      const cat = await tx.orm.public.Cat.where({ id: catId }).first();
      if (!cat || cat.deletedAt !== null) {
        throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
      }

      const deletedCount = await tx.orm.public.CatCare.where({ userId, catId }).deleteAndCount();
      if (deletedCount === 0) {
        return { careCount: cat.careCount, isCared: false };
      }

      const nextCareCount = Math.max(0, cat.careCount - 1);
      await tx.orm.public.Cat.where({ id: catId }).update({ careCount: nextCareCount });

      return { careCount: nextCareCount, isCared: false };
    });
  }
}
