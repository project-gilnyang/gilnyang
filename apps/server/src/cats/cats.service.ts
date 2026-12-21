// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (도감 발급 · 수정 · 조회 · 삭제 · 타 담당 계약)
// 📍 이 파일: apps/server/src/cats/cats.service.ts
// 🔨 상태: 구현 완료 — 도감 CRUD · 계약 3종 · 응급 제보 afterCommit 알림 연결.
// 🔗 협력 및 연결 — cats.controller.ts, cats.service.ts, cat-analyses/, notifications/, neighborhoods/.
// 📚 근거 — 00 §6, 02 §5.7·§6.7~6.11·§9, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { randomInt } from 'node:crypto';

import { toKst } from '@gilnyang/shared';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { resolveCoatAttribute } from '../cat-analyses/cat-metadata.constants.js';
import { afterCommit } from '../common/transaction/after-commit.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import {
  NOTIFICATION_TARGET_TYPE,
  NOTIFICATION_TYPE,
} from '../notifications/notification.types.js';
import { NotificationService } from '../notifications/notifications.service.js';
import { UsersService } from '../users/users.service.js';
import { blurCatLocation } from './cat-location.js';
import {
  CatsRepository,
  PUBLIC_CAT_FILTER,
  type CatRecord,
  type CatWithAuthor,
  type PublicCatFilter,
} from './cats.repository.js';
import type { DeleteCatsCatIdResponseDto } from './dto/delete-cats-catid.dto.js';
import {
  MY_CATS_SORT,
  type MyCatItemDto,
  type GetCatsMineQueryDto,
  type GetCatsMineResponseDto,
} from './dto/get-cats-mine.dto.js';
import type { GetCatsCatIdResponseDto } from './dto/get-cats-catid.dto.js';
import type { PatchCatsCatIdDto, PatchCatsCatIdResponseDto } from './dto/patch-cats-catid.dto.js';
import type { PostCatsDto, PostCatsResponseDto } from './dto/post-cats.dto.js';

/**
 * 남의 카드 수정 · 삭제 시도 처리 (02 §3.2).
 * - 남에게 보이는 카드(공개)는 존재를 숨기지 않으므로 403
 * - 운영자 숨김 카드 · 정지된 작성자의 카드는 남에게 없는 카드와 같으므로 404
 */
function assertAuthor(detail: CatWithAuthor, userId: number, forbiddenMessage: string): void {
  if (detail.cat.authorId === userId) return;
  const isVisibleToOthers = !detail.cat.isHiddenByAdmin && detail.author.status !== 'SUSPENDED';
  if (!isVisibleToOthers) {
    throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
  }
  throw new ForbiddenException(forbiddenMessage);
}

const BASE_RARE_PERCENT = 2;
const FIELD_VERIFIED_RARE_PERCENT = 4;
const EMERGENCY_NOTIFY_RADIUS_KM = 3;
const EMERGENCY_NOTIFY_TITLE = '🚨 근처에 도움이 필요한 냥이가 있어요';

@Injectable()
export class CatsService {
  constructor(
    private readonly repository: CatsRepository,
    private readonly neighborhoodService: NeighborhoodService,
    private readonly notificationService: NotificationService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * [담당 간 계약] C 지도 핀 등에서 사용하는 공개 가능 카드 필터 조건.
   */
  publicFilter(): PublicCatFilter {
    return PUBLIC_CAT_FILTER;
  }

  /**
   * [담당 간 계약] 어드민 A6에서 냥이 카드 숨김/숨김 해제 처리.
   * 작성자 알림 발송은 호출 측(C A6) 책임이다.
   */
  async setHidden(tx: Tx, catId: number, hidden: boolean, adminId: number): Promise<void> {
    const updated = await this.repository.setHidden(tx, catId, hidden, adminId);
    if (!updated) {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }
  }

  async createCat(userId: number, dto: PostCatsDto): Promise<PostCatsResponseDto> {
    const attribute = resolveCoatAttribute(dto.coatCode);
    if (!attribute) {
      throw new BadRequestException('올바르지 않은 모색 코드예요.');
    }

    const cat = await this.repository.createCatFromAnalysis({
      userId,
      analysisId: dto.analysisId,
      name: dto.name.trim(),
      coatCode: dto.coatCode,
      attribute,
      earCut: dto.earCut,
      note: dto.note?.trim() || null,
      lat: dto.lat,
      lng: dto.lng,
      regionName: dto.regionName.trim(),
      isEmergency: dto.isEmergency,
      issueCatalogNo: (tx) => this.usersService.nextCatalogNo(tx, userId),
      computeIsRare: ({ isFieldVerified, hasDuplicateImageHash }) => {
        if (hasDuplicateImageHash) {
          return false;
        }
        const percent = isFieldVerified ? FIELD_VERIFIED_RARE_PERCENT : BASE_RARE_PERCENT;
        return randomInt(100) < percent;
      },
      onCreated: (tx, createdCat) => {
        if (!createdCat.isEmergency) return;
        afterCommit(tx, async () => {
          const guardianIds = await this.neighborhoodService.findGuardianIdsWithin(
            createdCat.lat,
            createdCat.lng,
            EMERGENCY_NOTIFY_RADIUS_KM,
            { excludeUserId: userId },
          );
          if (guardianIds.length === 0) return;

          await Promise.all(
            guardianIds.map((guardianId) =>
              this.notificationService.notify({
                userId: guardianId,
                type: NOTIFICATION_TYPE.EMERGENCY_CAT,
                title: EMERGENCY_NOTIFY_TITLE,
                targetName: createdCat.name,
                targetType: NOTIFICATION_TARGET_TYPE.CAT,
                targetId: createdCat.id,
              }),
            ),
          );
        });
      },
    });

    return {
      id: cat.id,
      catalogNo: cat.catalogNo,
      name: cat.name,
      coatCode: cat.coatCode,
      attribute: cat.attribute,
      earCut: cat.earCut,
      note: cat.note,
      regionName: cat.regionName,
      isRare: cat.isRare,
      isFieldVerified: cat.isFieldVerified,
      cutoutImageUrl: cat.cutoutImageUrl,
      artBgUrl: cat.artBgUrl,
      bodyBgUrl: cat.bodyBgUrl,
      createdAt: toKst(cat.createdAt).format(),
    };
  }

  async updateCat(
    userId: number,
    catId: number,
    dto: PatchCatsCatIdDto,
  ): Promise<PatchCatsCatIdResponseDto> {
    const detail = await this.repository.findByIdWithAuthor(catId);
    if (!detail || detail.cat.deletedAt !== null) {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }
    assertAuthor(detail, userId, '내가 등록한 카드만 수정할 수 있어요.');

    const updatePayload: Partial<
      Pick<
        CatRecord,
        'name' | 'coatCode' | 'attribute' | 'earCut' | 'note' | 'lat' | 'lng' | 'regionName'
      >
    > = {};

    if (dto.name !== undefined) updatePayload.name = dto.name.trim();
    if (dto.coatCode !== undefined) {
      const attribute = resolveCoatAttribute(dto.coatCode);
      if (!attribute) {
        throw new BadRequestException('올바르지 않은 모색 코드예요.');
      }
      updatePayload.coatCode = dto.coatCode;
      updatePayload.attribute = attribute;
    }
    if (dto.earCut !== undefined) updatePayload.earCut = dto.earCut;
    if (dto.note !== undefined) updatePayload.note = dto.note?.trim() || null;
    if (dto.lat !== undefined) updatePayload.lat = dto.lat;
    if (dto.lng !== undefined) updatePayload.lng = dto.lng;
    if (dto.regionName !== undefined) updatePayload.regionName = dto.regionName.trim();

    const updated = await this.repository.updateCat(catId, userId, updatePayload);
    if (!updated) {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }

    return {
      id: updated.id,
      updatedAt: toKst(updated.updatedAt).format(),
    };
  }

  async getMyCats(userId: number, query: GetCatsMineQueryDto): Promise<GetCatsMineResponseDto> {
    const sort = query.sort ?? MY_CATS_SORT.LATEST;
    const limit = query.limit ?? 20;

    const { items, nextCursor, totalCount } = await this.repository.findMyCats(userId, {
      sort,
      cursor: query.cursor,
      limit,
    });

    const mappedItems: MyCatItemDto[] = items.map((cat) => ({
      id: cat.id,
      catalogNo: cat.catalogNo,
      name: cat.name,
      coatCode: cat.coatCode,
      attribute: cat.attribute,
      earCut: cat.earCut,
      regionName: cat.regionName,
      isRare: cat.isRare,
      isFieldVerified: cat.isFieldVerified,
      cutoutImageUrl: cat.cutoutImageUrl,
      artBgUrl: cat.artBgUrl,
      bodyBgUrl: cat.bodyBgUrl,
      careCount: cat.careCount,
      isHiddenByAdmin: cat.isHiddenByAdmin,
      createdAt: toKst(cat.createdAt).format(),
    }));

    return {
      items: mappedItems,
      nextCursor,
      totalCount,
    };
  }

  async getCatDetail(viewerUserId: number | null, catId: number): Promise<GetCatsCatIdResponseDto> {
    const detail = await this.repository.findByIdWithAuthor(catId);
    if (!detail || detail.cat.deletedAt !== null || detail.author.status === 'SUSPENDED') {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }

    const isMine = viewerUserId !== null && detail.cat.authorId === viewerUserId;
    if (detail.cat.isHiddenByAdmin && !isMine) {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }

    // 정확한 좌표는 작성자 본인만 받는다(수정 화면에 필요, 02 §5.8).
    const location = isMine ? detail.cat : blurCatLocation(detail.cat);

    const isCared =
      viewerUserId !== null ? await this.repository.isCaredByUser(viewerUserId, catId) : false;

    const authorNickname =
      detail.author.status === 'WITHDRAWN' ? '탈퇴한 사용자' : detail.author.nickname;

    return {
      id: detail.cat.id,
      catalogNo: detail.cat.catalogNo,
      name: detail.cat.name,
      coatCode: detail.cat.coatCode,
      attribute: detail.cat.attribute,
      earCut: detail.cat.earCut,
      note: detail.cat.note,
      lat: location.lat,
      lng: location.lng,
      regionName: detail.cat.regionName,
      isRare: detail.cat.isRare,
      isFieldVerified: detail.cat.isFieldVerified,
      cutoutImageUrl: detail.cat.cutoutImageUrl,
      artBgUrl: detail.cat.artBgUrl,
      bodyBgUrl: detail.cat.bodyBgUrl,
      careCount: detail.cat.careCount,
      authorNickname,
      isMine,
      isCared,
      isHiddenByAdmin: detail.cat.isHiddenByAdmin,
      createdAt: toKst(detail.cat.createdAt).format(),
    };
  }

  async deleteCat(userId: number, catId: number): Promise<DeleteCatsCatIdResponseDto> {
    const detail = await this.repository.findByIdWithAuthor(catId);
    if (!detail || detail.cat.deletedAt !== null) {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }
    assertAuthor(detail, userId, '내가 등록한 카드만 삭제할 수 있어요.');

    const deleted = await this.repository.softDeleteCat(catId, userId, new Date());
    if (!deleted) {
      throw new NotFoundException('고양이 카드를 찾을 수 없어요.');
    }

    return { deleted: true };
  }
}
