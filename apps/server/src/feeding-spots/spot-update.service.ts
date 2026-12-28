// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (밥자리 수정)
// 📍 이 파일: apps/server/src/feeding-spots/spot-update.service.ts
// 🔨 상태: 구현(2026-12-28) — PATCH /feeding-spots/:spotId
// 🔗 협력 및 연결 — feeding-spots.controller.ts, C NeighborhoodService(3km) · KakaoLocalClient(주소).
//    feeding_sos(D)는 위치 잠금을 위해 읽기만 해요.
// 📚 근거 — 03 §6.7.
//
// 누적 급식 수 · 급식 기록은 건드리지 않아요. 3km · 주소 확인은 위치를 옮길 때만 해요.
// ══════════════════════════════════════════════════════════════
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { KakaoLocalClient } from '../neighborhoods/kakao-local.client.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type { PatchFeedingSpotsSpotidDto } from './dto/patch-feeding-spots-spotid.dto.js';
import { SPOT_KEY_PATTERN } from './dto/post-feeding-spots.dto.js';
import { FeedingSpotsRepository } from './feeding-spots.repository.js';
import type { SpotLocation } from './feeding-spots.types.js';

/** feeding_spots.id(INT)의 최댓값 */
const MAX_INT = 2_147_483_647;

type SpotErrorCode = 'SPOT_OUT_OF_RANGE' | 'SPOT_ADDRESS_NOT_FOUND' | 'SPOT_LOCATION_LOCKED';

const spotError = (code: SpotErrorCode) =>
  new BadRequestException({ code: ERROR_CODE[code], message: ERROR_DEFINITIONS[code].message });

@Injectable()
export class SpotUpdateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: FeedingSpotsRepository,
    private readonly neighborhoods: NeighborhoodService,
    private readonly kakaoLocal: KakaoLocalClient,
  ) {}

  /**
   * 내 밥자리를 수정해요. 남의 것 · 없는 것 · 삭제한 것은 404예요.
   * 진행 중 SOS(OPEN · ACCEPTED)가 있으면 위치를 옮길 수 없어요. 카카오 호출은 트랜잭션 밖에서 해요.
   */
  async update(user: RequestUser, spotId: number, dto: PatchFeedingSpotsSpotidDto): Promise<void> {
    if (spotId < 1 || spotId > MAX_INT) throw new NotFoundException();

    const spot = await this.repository.findById(spotId);
    if (spot === null || spot.authorId !== user.id || spot.deletedAt !== null) {
      throw new NotFoundException();
    }
    const location = await this.resolveNewLocation(user, spot, dto);

    await this.prisma.db.transaction(async (tx: Tx) => {
      // 밥자리 → SOS 순서로 잠가요(D의 SOS 처리와 같은 순서).
      const locked = await this.repository.lockById(tx, spotId);
      if (locked === null || locked.deletedAt !== null) throw new NotFoundException();
      if (location && (await this.repository.lockActiveSosStatus(tx, spotId)) !== null) {
        throw spotError('SPOT_LOCATION_LOCKED');
      }

      await this.repository.update(tx, spotId, {
        alias: dto.alias,
        ...(dto.memo === undefined ? {} : { memo: dto.memo || null }),
        ...location,
      });
      await this.replaceImages(tx, user.id, spotId, dto.imageKeys);
    });
  }

  /** 위치를 옮기지 않으면 null. 옮기면 3km와 주소를 확인해 저장할 칸을 돌려줘요. */
  private async resolveNewLocation(
    user: RequestUser,
    spot: { lat: number; lng: number },
    { lat, lng }: PatchFeedingSpotsSpotidDto,
  ): Promise<SpotLocation | null> {
    if (lat === undefined || lng === undefined) return null;
    if (lat === spot.lat && lng === spot.lng) return null;

    if (!(await this.neighborhoods.isWithinActivityRange(user.id, lat, lng))) {
      throw spotError('SPOT_OUT_OF_RANGE');
    }
    const address = await this.kakaoLocal.coordToAddress(lat, lng);
    const regionName = address
      ? `${address.region_2depth_name} ${address.region_3depth_name}`.trim()
      : '';
    if (!address || !regionName) throw spotError('SPOT_ADDRESS_NOT_FOUND');

    return { lat, lng, regionName, address: address.address_name };
  }

  /** 빠진 사진은 deleted_at, 남은 사진은 순서 갱신, 새 사진은 추가해요. */
  private async replaceImages(
    tx: Tx,
    userId: number,
    spotId: number,
    keys: string[],
  ): Promise<void> {
    const current = await this.repository.findImages(tx, spotId);
    const idByKey = new Map(current.map((image) => [image.key, image.id]));
    const ownPrefix = `private/spot/${userId}/`;
    // 새 사진은 내가 올린 것만 받아요.
    if (
      !keys.every(
        (key) => idByKey.has(key) || (key.startsWith(ownPrefix) && SPOT_KEY_PATTERN.test(key)),
      )
    ) {
      throw new BadRequestException('사진을 다시 올려 주세요.');
    }

    for (const image of current) {
      if (!keys.includes(image.key)) await this.repository.deleteImage(tx, image.id);
    }
    for (const [index, key] of keys.entries()) {
      const id = idByKey.get(key);
      if (id === undefined) await this.repository.createImage(tx, spotId, key, index + 1);
      else await this.repository.orderImage(tx, id, index + 1);
    }
  }
}
