// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 비즈니스 정책 (내 활동 동네 API)
// 📍 이 파일: apps/server/src/neighborhoods/my-neighborhoods.service.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — neighborhoods.controller.ts, neighborhoods.repository.ts, neighborhood-search.service.ts(verifyRegion)
// 📚 근거 — 03 §6.11 · §8, 06 API, ERD user_neighborhoods.
//
// 다른 담당이 부르는 계약 함수는 neighborhoods.service.ts에 있고, 여기는 화면(MY7~MY23)용 API만 다뤄요.
// 첫 동네는 승급 때 setInitial로만 만들어요(03 §6.11). 삭제 API는 없어요.
// 동네 확인(카카오 호출)은 DB 트랜잭션을 열기 전에 해요.
// NEIGHBORHOOD_DUPLICATE · NEIGHBORHOOD_NOT_ADDABLE은 정책에 code가 없어 C가 정했어요(2026-12-24).
// ══════════════════════════════════════════════════════════════

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS, PERIOD_DAYS, dayjs, toKst } from '@gilnyang/shared';

import { PrismaService } from '../database/prisma.service.js';
import { NeighborhoodSearchService } from './neighborhood-search.service.js';
import { NeighborhoodRepository } from './neighborhoods.repository.js';
import type { MeNeighborhoodsResponseDto } from './dto/get-me-neighborhoods.dto.js';
import type { PostMeNeighborhoodsDto } from './dto/post-me-neighborhoods.dto.js';

@Injectable()
export class MyNeighborhoodsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: NeighborhoodRepository,
    private readonly search: NeighborhoodSearchService,
  ) {}

  async list(userId: number): Promise<MeNeighborhoodsResponseDto> {
    const rows = await this.repository.findByUser(userId);
    return {
      neighborhoods: rows.map(({ slot, regionCode, regionName, lat, lng, lockedUntil }) => ({
        slot,
        regionCode,
        regionName,
        lat,
        lng,
        lockedUntil: toKst(lockedUntil).format(),
      })),
    };
  }

  /** 동네 2를 추가하고 14일 잠가요. */
  async add(userId: number, dto: PostMeNeighborhoodsDto): Promise<MeNeighborhoodsResponseDto> {
    const region = await this.#verify(dto);

    await this.#translateUnique(() =>
      this.prisma.db.transaction(async (tx) => {
        const rows = await this.repository.findByUser(userId, tx);
        if (rows.length !== 1) throw notAddable();
        if (rows[0]!.regionCode === region.regionCode) throw duplicate();

        await this.repository.create(tx, {
          userId,
          slot: rows[0]!.slot === 1 ? 2 : 1,
          ...region,
          lockedUntil: lockedUntilFromNow(),
        });
      }),
    );

    return this.list(userId);
  }

  /** 잠금이 지난 동네만 바꾸고 다시 14일 잠가요. */
  async change(
    userId: number,
    slot: number,
    dto: PostMeNeighborhoodsDto,
  ): Promise<MeNeighborhoodsResponseDto> {
    if (slot !== 1 && slot !== 2) {
      throw new BadRequestException('동네 칸 번호는 1 또는 2여야 해요.');
    }
    const region = await this.#verify(dto);

    await this.#translateUnique(() =>
      this.prisma.db.transaction(async (tx) => {
        const rows = await this.repository.findByUser(userId, tx);
        const current = rows.find((row) => row.slot === slot);
        if (!current) throw new NotFoundException();
        if (current.lockedUntil > new Date()) throw locked();
        if (rows.some((row) => row.regionCode === region.regionCode)) throw duplicate();

        // 읽은 뒤에 다른 요청이 먼저 바꿨으면 잠금 조건에 걸려 0행이에요.
        const changed = await this.repository.changeIfUnlocked(tx, userId, slot, {
          ...region,
          lockedUntil: lockedUntilFromNow(),
        });
        if (!changed) throw locked();
      }),
    );

    return this.list(userId);
  }

  async #verify({ regionCode, regionName }: PostMeNeighborhoodsDto) {
    const region = await this.search.verifyRegion(regionCode, regionName);
    if (!region) throw new BadRequestException('동네를 다시 선택해 주세요.');
    return region;
  }

  /** 동시에 들어온 요청은 DB 유니크 제약에 걸려요. 500 대신 정해진 409로 바꿔요. */
  async #translateUnique(run: () => Promise<void>): Promise<void> {
    try {
      await run();
    } catch (error) {
      if (isUniqueViolation(error, 'user_neighborhoods_user_id_region_code')) throw duplicate();
      if (isUniqueViolation(error, 'user_neighborhoods_user_id_slot')) throw notAddable();
      throw error;
    }
  }
}

function lockedUntilFromNow(): Date {
  return dayjs().add(PERIOD_DAYS.neighborhoodChangeLock, 'day').toDate();
}

/** sqlState '23505' = UNIQUE 위반. 제약 이름 뒤에 해시가 붙을 수 있어 앞부분으로 비교해요. */
function isUniqueViolation(error: unknown, name: string): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { sqlState, constraint } = error as { sqlState?: unknown; constraint?: unknown };
  return sqlState === '23505' && typeof constraint === 'string' && constraint.startsWith(name);
}

function locked() {
  return new BadRequestException({
    code: ERROR_CODE.NEIGHBORHOOD_LOCKED,
    message: ERROR_DEFINITIONS.NEIGHBORHOOD_LOCKED.message,
  });
}

function duplicate() {
  return new ConflictException({
    code: ERROR_CODE.NEIGHBORHOOD_DUPLICATE,
    message: ERROR_DEFINITIONS.NEIGHBORHOOD_DUPLICATE.message,
  });
}

function notAddable() {
  return new ConflictException({
    code: ERROR_CODE.NEIGHBORHOOD_NOT_ADDABLE,
    message: ERROR_DEFINITIONS.NEIGHBORHOOD_NOT_ADDABLE.message,
  });
}
