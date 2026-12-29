// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 어드민 콘텐츠 관리(A6)
// 📍 이 파일: apps/server/src/admin/contents/contents.service.ts
// 🔨 상태: 구현(2026-12-29) — 목록 · 상세 · 숨김 · 해제
// 🔗 협력 및 연결 — contents.repository.ts, B CatsService.setHidden, C SpotService.setHidden,
//    D SosService.closeActiveBySpot, A NotificationService.notify, B ImageUrlService.sign
// 📚 근거 — 00 §6.5, 03 §7 · §8.2, Figma 656:689(알림 문구)
// ══════════════════════════════════════════════════════════════
// 숨김 순서: 대상 행 잠금 → 삭제 · 정지 · 현재 상태 확인 → setHidden → (밥자리) SOS 마감 → 커밋 뒤 작성자 알림.
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { dayjs, ERROR_CODE, ERROR_DEFINITIONS, toKst } from '@gilnyang/shared';

import { CatsService } from '../../cats/cats.service.js';
import { afterCommit } from '../../common/transaction/after-commit.js';
import { PrismaService } from '../../database/prisma.service.js';
import { SosService } from '../../feeding-sos/feeding-sos.service.js';
import { SpotService } from '../../feeding-spots/feeding-spots.service.js';
import { NotificationService } from '../../notifications/notifications.service.js';
import { ImageUrlService } from '../../uploads/image-url.service.js';
import type { ContentType } from './content-params.js';
import { AdminContentsRepository } from './contents.repository.js';
import type { GetAdminContentResponseDto } from './dto/get-contents-type-id.dto.js';
import type {
  AdminContentListItemDto,
  ContentStatus,
  GetAdminContentsQueryDto,
  GetAdminContentsResponseDto,
} from './dto/get-contents-type.dto.js';

/** 작성자 알림 제목 (Figma `A6` 정책 메모 656:689) */
const NOTICE_TITLE = {
  cats: {
    hidden: '🚫 운영자가 냥이 카드를 숨겼어요',
    unhidden: '🔄 운영자가 냥이 카드 숨김을 풀었어요',
  },
  'feeding-spots': {
    hidden: '🚫 운영자가 밥자리를 숨겼어요',
    unhidden: '🔄 운영자가 밥자리 숨김을 풀었어요',
  },
} as const;

/** 겹치면 삭제됨 → 정지로 숨김 → 숨김 순서예요. */
function toStatus(
  row: { deletedAt: Date | null; isHiddenByAdmin: boolean },
  authorStatus: string,
): ContentStatus {
  if (row.deletedAt) return 'DELETED';
  if (authorStatus === 'SUSPENDED') return 'SUSPENDED_HIDDEN';
  return row.isHiddenByAdmin ? 'HIDDEN' : 'VISIBLE';
}

function toKstOrNull(value: Date | null | undefined): string | null {
  return value ? toKst(value).format() : null;
}

function stateChanged(): ConflictException {
  return new ConflictException({
    code: ERROR_CODE.STATE_CHANGED,
    message: ERROR_DEFINITIONS.STATE_CHANGED.message,
  });
}

@Injectable()
export class AdminContentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: AdminContentsRepository,
    private readonly catsService: CatsService,
    private readonly spotService: SpotService,
    private readonly sosService: SosService,
    private readonly notifications: NotificationService,
    private readonly imageUrl: ImageUrlService,
  ) {}

  async list(
    type: ContentType,
    query: GetAdminContentsQueryDto,
  ): Promise<GetAdminContentsResponseDto> {
    const filter = {
      status: query.status,
      q: query.q || undefined,
      userId: query.userId,
      page: query.page ?? 1,
    };

    if (type === 'cats') {
      // 삭제한 냥이 카드는 A6에 없어요(`삭제됨`은 밥자리 탭에만 있어요).
      if (filter.status === 'DELETED') return { items: [], totalCount: 0 };
      const { items, totalCount } = await this.repository.listCats(filter);
      return {
        totalCount,
        items: items.map((row): AdminContentListItemDto => {
          const author = row.author!;
          return {
            id: row.id,
            name: row.name,
            thumbnailUrl: row.cutoutImageUrl,
            authorId: row.authorId,
            authorNickname: author.status === 'WITHDRAWN' ? null : author.nickname,
            regionName: row.regionName,
            createdAt: toKst(row.createdAt).format(),
            status: toStatus(row, author.status),
            careCount: row.careCount,
            openSosStatus: null,
          };
        }),
      };
    }

    const { items, totalCount } = await this.repository.listSpots(filter);
    return {
      totalCount,
      items: await Promise.all(
        items.map(async (row): Promise<AdminContentListItemDto> => {
          const author = row.author!;
          const cover = row.images[0]?.imageUrl;
          return {
            id: row.id,
            name: row.alias,
            thumbnailUrl: cover ? await this.imageUrl.sign(cover) : null,
            authorId: row.authorId,
            authorNickname: author.status === 'WITHDRAWN' ? null : author.nickname,
            regionName: row.regionName,
            createdAt: toKst(row.createdAt).format(),
            status: toStatus(row, author.status),
            careCount: null,
            openSosStatus: (row.sosRequests[0]?.status as 'OPEN' | 'ACCEPTED') ?? null,
          };
        }),
      ),
    };
  }

  async detail(type: ContentType, id: number): Promise<GetAdminContentResponseDto> {
    if (type === 'cats') {
      const cat = await this.repository.findCat(id);
      if (!cat) throw new NotFoundException('콘텐츠를 찾을 수 없어요.');
      return {
        ...this.#commonDetail(cat, cat.author!, cat.hiddenByAdmin?.email ?? null),
        type,
        name: cat.name,
        cat: {
          catalogNo: cat.catalogNo,
          coatCode: cat.coatCode,
          attribute: cat.attribute,
          earCut: cat.earCut,
          note: cat.note,
          isRare: cat.isRare,
          isFieldVerified: cat.isFieldVerified,
          cutoutImageUrl: cat.cutoutImageUrl,
          artBgUrl: cat.artBgUrl,
          bodyBgUrl: cat.bodyBgUrl,
          careCount: cat.careCount,
        },
        spot: null,
      };
    }

    const spot = await this.repository.findSpot(id);
    if (!spot) throw new NotFoundException('콘텐츠를 찾을 수 없어요.');
    const sos = spot.sosRequests[0];
    return {
      ...this.#commonDetail(spot, spot.author!, spot.hiddenByAdmin?.email ?? null),
      type,
      name: spot.alias,
      cat: null,
      spot: {
        memo: spot.memo,
        address: spot.address,
        lat: spot.lat,
        lng: spot.lng,
        imageUrls: await Promise.all(spot.images.map((i) => this.imageUrl.sign(i.imageUrl))),
        totalFeedCount: spot.totalFeedCount,
        openSos: sos
          ? {
              status: sos.status as 'OPEN' | 'ACCEPTED',
              // DATE 칸은 UTC 자정으로 읽혀서 UTC 그대로 날짜만 잘라요.
              targetDate: dayjs.utc(sos.targetDate).format('YYYY-MM-DD'),
            }
          : null,
      },
    };
  }

  hide(type: ContentType, id: number, adminId: number): Promise<void> {
    return this.#setHidden(type, id, true, adminId);
  }

  unhide(type: ContentType, id: number, adminId: number): Promise<void> {
    return this.#setHidden(type, id, false, adminId);
  }

  async #setHidden(type: ContentType, id: number, hidden: boolean, adminId: number): Promise<void> {
    await this.prisma.db.transaction(async (tx) => {
      const target = await this.repository.lockContent(tx, type, id);
      if (!target) throw new NotFoundException('콘텐츠를 찾을 수 없어요.');
      if (target.deletedAt) {
        throw new ConflictException({
          code: ERROR_CODE.CONTENT_DELETED,
          message: ERROR_DEFINITIONS.CONTENT_DELETED.message,
        });
      }
      // 작성자가 정지 중이면 A6에서 바꿀 수 없고(A6-6 잠금), 이미 원하는 상태면 알림이 두 번 가지 않게 거절해요.
      if (await this.repository.isAuthorSuspended(tx, target.authorId)) throw stateChanged();
      if (target.isHiddenByAdmin === hidden) throw stateChanged();

      if (type === 'cats') {
        await this.catsService.setHidden(tx, id, hidden, adminId);
      } else {
        await this.spotService.setHidden(tx, id, hidden, adminId);
        // 수락자에게 가는 SOS_CLOSED 알림은 D 함수가 커밋 뒤에 보내요.
        if (hidden) await this.sosService.closeActiveBySpot(tx, id, 'ADMIN_ACTION');
      }

      // 탈퇴한 작성자에게는 notify가 저장하지 않아요.
      afterCommit(tx, () =>
        this.notifications.notify({
          userId: target.authorId,
          type: hidden ? 'CONTENT_HIDDEN' : 'CONTENT_UNHIDDEN',
          title: NOTICE_TITLE[type][hidden ? 'hidden' : 'unhidden'],
          targetName: target.name,
          targetType: type === 'cats' ? 'CAT' : 'SPOT',
          targetId: id,
        }),
      );
    });
  }

  #commonDetail(
    row: {
      id: number;
      authorId: number;
      regionName: string;
      isHiddenByAdmin: boolean;
      hiddenAt: Date | null;
      deletedAt: Date | null;
      createdAt: Date;
    },
    author: { nickname: string | null; role: string; status: string; suspendedAt: Date | null },
    hiddenByAdminEmail: string | null,
  ) {
    const isWithdrawn = author.status === 'WITHDRAWN';
    return {
      id: row.id,
      status: toStatus(row, author.status),
      authorId: row.authorId,
      authorNickname: isWithdrawn ? null : author.nickname,
      authorRole: isWithdrawn ? null : (author.role as 'BUTLER' | 'GUARDIAN_BUTLER'),
      regionName: row.regionName,
      createdAt: toKst(row.createdAt).format(),
      hiddenAt: row.isHiddenByAdmin ? toKstOrNull(row.hiddenAt) : null,
      hiddenByAdminEmail: row.isHiddenByAdmin ? hiddenByAdminEmail : null,
      authorSuspendedAt: author.status === 'SUSPENDED' ? toKstOrNull(author.suspendedAt) : null,
      deletedAt: toKstOrNull(row.deletedAt),
    };
  }
}
