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

import { ERROR_CODE } from '@gilnyang/shared';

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

    // 한 사람은 카드마다 1번만 챙길 수 있어서(UNIQUE) 카드마다 -1. 읽고 쓰지 않고 한 번의 UPDATE로 줄여요.
    const catIds = [...new Set(cares.map((care) => care.catId))];
    await tx.orm.public.Cat.where((c) => c.id.in(catIds)).updateAndCount((c, { fns }) => ({
      careCount: fns.raw`GREATEST(${c.careCount} - 1, 0)`.returns('pg/int4@1'),
    }));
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
    onCreated?: (tx: Tx, cat: CatRecord) => void;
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
        throw new BadRequestException({
          code: ERROR_CODE.ANALYSIS_EXPIRED,
          message: '만료된 분석 작업이에요. 다시 분석해 주세요.',
        });
      }

      const consumedCount = await tx.orm.public.CatAnalysis.where({
        id: params.analysisId,
        userId: params.userId,
      })
        .where((c) => c.usedAt.isNull())
        .where((c) => c.expiresAt.gt(now))
        .updateAndCount({ usedAt: now });

      if (consumedCount === 0) {
        throw new ConflictException({
          code: ERROR_CODE.ANALYSIS_ALREADY_USED,
          message: '이미 도감에 등록된 분석 작업이에요.',
        });
      }

      // 도감 번호 발급 (02 §5.6): 한 문장으로 +1 하고 이전 값을 받아 동시 등록에도 번호가 겹치지 않게 해요.
      // TODO(A): UserService.nextCatalogNo(tx, userId)가 구현되면 아래 UPDATE를 그 함수 호출로 바꿔요.
      //          users는 A의 테이블이라(00 §6.1) 그때까지만 B가 임시로 직접 UPDATE해요.
      const [issued] = await tx.orm.public.User.where({ id: params.userId })
        .select('nextCatalogNo')
        .updateAll((u, { fns }) => ({
          nextCatalogNo: fns.raw`${u.nextCatalogNo} + 1`.returns('pg/int4@1'),
        }));
      if (!issued) {
        throw new NotFoundException('사용자 정보를 찾을 수 없어요.');
      }
      const catalogNo = issued.nextCatalogNo - 1;

      const existingSameHash = await tx.orm.public.Cat.where({
        imageHash: analysis.imageHash,
      }).first();

      const isRare = params.computeIsRare({
        isFieldVerified: analysis.isFieldVerified,
        hasDuplicateImageHash: existingSameHash !== null,
      });

      const cat = await tx.orm.public.Cat.create({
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

      params.onCreated?.(tx, cat);
      return cat;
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
      // 운영자 숨김 카드는 남에게 없는 카드와 같지만, 작성자 본인은 볼 수 있어 챙길 수도 있어요 (02 §5.7 · §6.12).
      if (!cat || cat.deletedAt !== null || (cat.isHiddenByAdmin && cat.authorId !== userId)) {
        throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
      }

      const author = await tx.orm.public.User.where({ id: cat.authorId }).first();
      if (!author || author.status === 'SUSPENDED') {
        throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
      }

      // 같은 사람이 동시에 두 번 눌러도 UNIQUE 오류가 나지 않게 이미 있으면 넣지 않아요(ON CONFLICT DO NOTHING).
      // 이미 챙긴 카드면 성공으로 보고 지금 수를 돌려줘요 (02 §6.12).
      const inserted = await tx.orm.public.CatCare.createAndCount([{ userId, catId }], {
        onConflict: 'skip',
        conflictOn: ['userId', 'catId'],
      });
      if (inserted === 0) {
        return { careCount: cat.careCount, isCared: true };
      }

      // 여러 사람이 동시에 챙겨도 수가 빠지지 않게 읽고 쓰지 않고 한 번의 UPDATE로 +1 해요.
      const [updated] = await tx.orm.public.Cat.where({ id: catId })
        .select('careCount')
        .updateAll((c, { fns }) => ({
          careCount: fns.raw`${c.careCount} + 1`.returns('pg/int4@1'),
        }));

      return { careCount: updated?.careCount ?? cat.careCount + 1, isCared: true };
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

      // 동시에 해제돼도 수가 어긋나지 않게 한 번의 UPDATE로 -1 해요(0 아래로 내려가지 않음).
      const [updated] = await tx.orm.public.Cat.where({ id: catId })
        .select('careCount')
        .updateAll((c, { fns }) => ({
          careCount: fns.raw`GREATEST(${c.careCount} - 1, 0)`.returns('pg/int4@1'),
        }));

      return { careCount: updated?.careCount ?? Math.max(0, cat.careCount - 1), isCared: false };
    });
  }
}
