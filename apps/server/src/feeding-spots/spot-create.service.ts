// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (밥자리 등록)
// 📍 이 파일: apps/server/src/feeding-spots/spot-create.service.ts
// 🔨 상태: 구현(2026-12-28) — POST /feeding-spots
// 🔗 협력 및 연결 — feeding-spots.controller.ts, neighborhoods의 NeighborhoodService · KakaoLocalClient.
// 📚 근거 — 03 §3.5 · §6.5. 주소를 서버가 채우는 것은 2026-12-24 결정(정책 미개정).
// ══════════════════════════════════════════════════════════════
import { BadRequestException, Injectable } from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS } from '@gilnyang/shared';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import { PrismaService } from '../database/prisma.service.js';
import { KakaoLocalClient } from '../neighborhoods/kakao-local.client.js';
import { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import type {
  PostFeedingSpotsDto,
  PostFeedingSpotsResponseDto,
} from './dto/post-feeding-spots.dto.js';
import { FeedingSpotsRepository } from './feeding-spots.repository.js';

type SpotErrorCode = 'SPOT_OUT_OF_RANGE' | 'SPOT_ADDRESS_NOT_FOUND';

const spotError = (code: SpotErrorCode) =>
  new BadRequestException({ code: ERROR_CODE[code], message: ERROR_DEFINITIONS[code].message });

@Injectable()
export class SpotCreateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: FeedingSpotsRepository,
    private readonly neighborhoods: NeighborhoodService,
    private readonly kakaoLocal: KakaoLocalClient,
  ) {}

  /**
   * 밥자리를 등록한다. 내가 올린 사진인지, 3km 안인지, 주소가 있는 곳인지 확인한 뒤
   * 밥자리와 사진을 한 트랜잭션에 저장한다. 카카오 호출은 트랜잭션 밖에서 한다.
   */
  async create(user: RequestUser, dto: PostFeedingSpotsDto): Promise<PostFeedingSpotsResponseDto> {
    const ownPrefix = `private/spot/${user.id}/`;
    if (!dto.imageKeys.every((key) => key.startsWith(ownPrefix))) {
      throw new BadRequestException('사진을 다시 올려 주세요.');
    }
    if (!(await this.neighborhoods.isWithinActivityRange(user.id, dto.lat, dto.lng))) {
      throw spotError('SPOT_OUT_OF_RANGE');
    }

    const address = await this.kakaoLocal.coordToAddress(dto.lat, dto.lng);
    // 구 + 동 (시 · 도 제외). 프론트 LocationPicker가 보여 주는 값과 같은 규칙이에요.
    const regionName = address
      ? `${address.region_2depth_name} ${address.region_3depth_name}`.trim()
      : '';
    if (!address || !regionName) {
      throw spotError('SPOT_ADDRESS_NOT_FOUND');
    }

    const id = await this.prisma.db.transaction(async (tx) => {
      const spotId = await this.repository.create(tx, {
        authorId: user.id,
        alias: dto.alias,
        memo: dto.memo || null,
        lat: dto.lat,
        lng: dto.lng,
        regionName,
        address: address.address_name,
      });
      await this.repository.createImages(tx, spotId, dto.imageKeys);
      return spotId;
    });
    return { id };
  }
}
