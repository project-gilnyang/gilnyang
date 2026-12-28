// ══════════════════════════════════════════════════════════════
// 👤 담당: C — DB 접근
// 📍 이 파일: apps/server/src/neighborhoods/neighborhoods.repository.ts
// 🔨 상태: setInitial · findGuardianIdsWithin · removeAllByUser · 내 활동 동네 API(2026-12-24)용 접근 구현 · 3km 안 확인(existsWithin, 2026-12-28).
// 🔗 협력 및 연결 — neighborhoods.service.ts가 사용. 테이블: user_neighborhoods(C 소유).
// 📚 근거 — 00 공통, 03 §5.2·§6.13, ERD user_neighborhoods.
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// 동네 1~2곳, 변경 14일 제한, 중심 반경 3km; PostGIS 사용.
// GET /api/v1/neighborhoods/search | 가드 M, A, S | 법정동 검색 (위저드 · 마이 공용)
// GET /api/v1/me/neighborhoods | 가드 M, A, G, S | 활동 동네
// POST /api/v1/me/neighborhoods | 가드 M, A, G, S | 동네 2 추가 (+14일)
// PATCH /api/v1/me/neighborhoods/:slot | 가드 M, A, G, S | 동네 바꾸기 (14일 안이면 `400`)
// 담당 간 계약 (해당 함수만 구현, 전체 담당 목록 참고):
// `SpotCoreService.canView(user, spot)` | 밥자리 열람 가능? (3km · 숨김 · 삭제 · 작성자 `ACTIVE`, 작성자 예외) | 없음 | D SOS
// `SpotService.findVisibleNear(user, bounds)` | 지도용 밥자리 목록 | 없음 | `GET /feeding-spots/nearby`
// `SpotService.setHidden(tx, spotId, hidden, adminId)` | 밥자리 운영자 숨김 | 없음 | C `A6`
// `SpotService.softDeleteAllByAuthor(tx, userId)` | 탈퇴자 밥자리 모두 삭제 (+ D 함수로 SOS 마감 · 오늘 기록 정리) | 없음 (SOS 알림은 D 함수) | A 탈퇴
// `SpotCoreService.changeFeedCount(tx, spotId, ±1)` | 누적 급식 수 (0 미만 방지) | 없음 | D 급식 기록 · SOS 완료 · 완료 취소
// `NeighborhoodService.setInitial(tx, userId, regions)` | 동네 1~2곳 + 14일 제한 | 없음 | D 승급 A · D `approve`
// `NeighborhoodService.findGuardianIdsWithin(lat, lng, km = 3, { excludeUserId })` | 반경 안 `ACTIVE` 수호집사 ID (PostGIS) | 없음 | B 응급 제보, D SOS
// `NeighborhoodService.removeAllByUser(tx, userId)` | 탈퇴자의 활동 동네 삭제 | 없음 | A 탈퇴

import { Injectable } from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import type { Tx } from '../common/transaction/transaction.types.js';

// 제외할 사람이 없을 때 쓰는 값. users.id는 1부터라 겹치지 않아요.
const NO_USER = -1;

export interface NewNeighborhood {
  userId: number;
  slot: number;
  regionCode: string;
  regionName: string;
  lat: number;
  lng: number;
  lockedUntil: Date;
}

export type NeighborhoodRow = Omit<NewNeighborhood, 'userId'>;

@Injectable()
export class NeighborhoodRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 좌표에서 radiusM(미터) 안에 활동 동네 중심이 있는 ACTIVE 수호집사의 ID. (03 §6.13)
   * 좌표 식은 공간 인덱스(idx_user_neighborhoods_geo)와 같은 ST_MakePoint(lng, lat)::geography예요.
   */
  async findGuardianIdsWithin(
    lat: number,
    lng: number,
    radiusM: number,
    excludeUserId?: number,
  ): Promise<number[]> {
    const plan = this.prisma.db.raw.sql`
      SELECT DISTINCT n.user_id
      FROM user_neighborhoods n
      JOIN users u ON u.id = n.user_id
      WHERE u.role = 'GUARDIAN_BUTLER'
        AND u.status = 'ACTIVE'
        AND n.user_id <> ${excludeUserId ?? NO_USER}
        AND ST_DWithin(
          ST_MakePoint(n.lng, n.lat)::geography,
          ST_MakePoint(${lng}::float8, ${lat}::float8)::geography,
          ${radiusM}::float8
        )
      ORDER BY n.user_id`
      .returnsRow({ user_id: 'pg/int4@1' })
      .build();

    const rows = await this.prisma.db.query(plan);
    return rows.map((r) => r.user_id);
  }

  /** 좌표에서 radiusM(미터) 안에 내 활동 동네 중심이 하나라도 있는가. (03 §6.5) */
  async existsWithin(userId: number, lat: number, lng: number, radiusM: number): Promise<boolean> {
    const plan = this.prisma.db.raw.sql`
      SELECT n.user_id
      FROM user_neighborhoods n
      WHERE n.user_id = ${userId}
        AND ST_DWithin(
          ST_MakePoint(n.lng, n.lat)::geography,
          ST_MakePoint(${lng}::float8, ${lat}::float8)::geography,
          ${radiusM}::float8
        )
      LIMIT 1`
      .returnsRow({ user_id: 'pg/int4@1' })
      .build();

    const rows = await this.prisma.db.query(plan);
    return rows.length > 0;
  }

  async existsByUser(tx: Tx, userId: number): Promise<boolean> {
    const row = await tx.orm.public.UserNeighborhood.where({ userId }).first();
    return Boolean(row);
  }

  async create(tx: Tx, row: NewNeighborhood): Promise<void> {
    await tx.orm.public.UserNeighborhood.create(row);
  }

  /** 내 활동 동네를 칸 번호순으로. 트랜잭션 안에서 읽을 때만 tx를 넘겨요. */
  findByUser(userId: number, tx?: Tx): PromiseLike<NeighborhoodRow[]> {
    return (tx?.orm ?? this.prisma.db.orm).public.UserNeighborhood.where({ userId })
      .orderBy((n) => n.slot.asc())
      .all();
  }

  /** 잠금이 지난 칸만 바꾸는 한 문장 UPDATE. 바뀐 행이 없으면 false. */
  async changeIfUnlocked(
    tx: Tx,
    userId: number,
    slot: number,
    values: Pick<NewNeighborhood, 'regionCode' | 'regionName' | 'lat' | 'lng' | 'lockedUntil'>,
  ): Promise<boolean> {
    const changed = await tx.orm.public.UserNeighborhood.where({ userId, slot })
      .where((n) => n.lockedUntil.lte(new Date()))
      .updateAndCount(values);
    return changed > 0;
  }

  async removeAllByUser(tx: Tx, userId: number): Promise<void> {
    await tx.orm.public.UserNeighborhood.where({ userId }).deleteAndCount();
  }
}
