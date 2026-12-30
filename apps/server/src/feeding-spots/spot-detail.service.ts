// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (밥자리 상세)
// 📍 이 파일: apps/server/src/feeding-spots/spot-detail.service.ts
// 🔨 상태: 구현(2026-12-24) — GET /feeding-spots/:spotId
// 🔗 협력 및 연결 — feeding-spots.controller.ts, D SosService.getSpotSosView, E ImageUrlService.sign.
// 📚 근거 — 03 §3.2 · §3.5 · §6.4 · §6.9 · §8.3.
// ══════════════════════════════════════════════════════════════
import { Injectable, NotFoundException } from '@nestjs/common';
import { toKst } from '@gilnyang/shared';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import { SosService } from '../feeding-sos/feeding-sos.service.js';
import { ImageUrlService } from '../uploads/image-url.service.js';
import type { GetFeedingSpotsSpotidResponseDto } from './dto/get-feeding-spots-spotid.dto.js';
import { FeedingSpotsRepository } from './feeding-spots.repository.js';
import { SpotCoreService } from './spot-core.service.js';

/** feeding_spots.id(INT)의 최댓값 */
const MAX_INT = 2_147_483_647;

@Injectable()
export class SpotDetailService {
  constructor(
    private readonly repository: FeedingSpotsRepository,
    private readonly spotCore: SpotCoreService,
    private readonly sosService: SosService,
    private readonly imageUrls: ImageUrlService,
  ) {}

  /**
   * 밥자리 상세. 볼 수 없으면(3km 밖, 남의 삭제 · 숨김 밥자리 등) 없는 밥자리와 똑같이 404예요.
   * 작성자는 삭제 · 숨김이어도 볼 수 있어요. 상세 주소 · 사진 키는 작성자에게만 담아요.
   */
  async getDetail(user: RequestUser, spotId: number): Promise<GetFeedingSpotsSpotidResponseDto> {
    if (spotId < 1 || spotId > MAX_INT) throw new NotFoundException();

    const spot = await this.repository.findById(spotId);
    if (spot === null || !(await this.spotCore.canView(user, spot))) {
      throw new NotFoundException();
    }

    const isMine = spot.authorId === user.id;
    const isDeleted = spot.deletedAt !== null;
    const [keys, authorNickname, sosView] = await Promise.all([
      this.repository.findImageKeys(spotId),
      this.repository.findNickname(spot.authorId),
      // 삭제한 밥자리(㉞)는 읽기 전용이라 SOS 버튼이 없어요.
      isDeleted ? null : this.sosService.getSpotSosView(user, spotId),
    ]);
    const photos = await Promise.all(keys.map((key) => this.imageUrls.sign(key)));

    return {
      id: spot.id,
      isMine,
      isDeleted,
      alias: spot.alias,
      memo: spot.memo,
      regionName: spot.regionName,
      // 키는 수정 화면이 남길 사진을 알려 줄 때 써요. 작성자에게만 담아요.
      ...(isMine ? { address: spot.address, imageKeys: keys } : {}),
      lat: spot.lat,
      lng: spot.lng,
      authorNickname: authorNickname ?? '',
      createdAt: toKst(spot.createdAt).format(),
      deletedAt: spot.deletedAt === null ? null : toKst(spot.deletedAt).format(),
      photos,
      totalFeedCount: spot.totalFeedCount,
      view: sosView?.view ?? null,
      sos: sosView?.sos ?? null,
    };
  }
}
