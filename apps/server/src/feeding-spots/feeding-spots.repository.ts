// ══════════════════════════════════════════════════════════════
// 👤 담당: C — DB 접근
// 📍 이 파일: apps/server/src/feeding-spots/feeding-spots.repository.ts
// 🔨 상태: 일부 구현(2026-12-22) — canView · nearby · 상세 조회(2026-12-24)와 누적 급식 수 갱신 · 등록 저장 · 삭제 · 수정(2026-12-28). 조회 · 갱신은 공용 DB 통합 테스트 확인(2026-12-22).
// 🔗 협력 및 연결 — spot-core.service.ts, feeding-spots.service.ts, spot-core.module.ts(provider 등록 · export).
// 📚 근거 — 03 §6.2(nearby) · §6.4(canView, PostGIS 3km) · §6.10(누적 급식 수), ERD feeding_spots · user_neighborhoods.
//
// Prisma 사용. 소유 테이블만 변경; 트랜잭션 클라이언트 전달.
// nearby 먼저 등록. PostGIS 3km 검증; 이웃 응답 주소 제외; 삭제 시 D 함수 호출.
// GET /api/v1/feeding-spots/nearby | 가드 M, A, G, S | 3km 안 밥자리 핀 (**지도 밥자리 핀의 유일한 출처**, 최대 300 · `truncated`)
// POST /api/v1/feeding-spots | 가드 M, A, G, S | 등록 (사진 1~3 · 별칭 ≤20 · 메모 ≤200 · 서버 3km 검증)
// GET /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 상세 + `view`(D `getSpotSosView`). 이웃 응답에 `address` 없음
// PATCH /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 수정 (활성 SOS면 위치 변경 `400`)
// DELETE /api/v1/feeding-spots/:spotId | 가드 M, A, G, S | 삭제 (쿼리 `expectedSosStatus=NONE\|OPEN\|ACCEPTED` → `409`, D 함수로 SOS 마감 · 오늘 기록 정리)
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
import { DISTANCE, todayKst } from '@gilnyang/shared';

import type { Tx } from '../common/transaction/transaction.types.js';
import { PrismaService } from '../database/prisma.service.js';
import type { MapBounds, NewSpot, SpotPin, SpotRow, SpotLocation } from './feeding-spots.types.js';

// 거리 조건은 PostGIS가 필요해 raw SQL로 써요. 좌표 식은 공간 인덱스와 같은 ST_MakePoint(lng, lat)::geography예요.
// 작성자 상태(users)와 활동 동네(user_neighborhoods)는 읽기만 해요.
// 이웃 열람 규칙(삭제 · 숨김 · 작성자 ACTIVE · 3km)은 selectVisible의 SQL 한 곳에만 둬요.

/** 화면 범위 조건 없이 밥자리 하나를 찾을 때 써요. */
const WHOLE_WORLD: MapBounds = { swLat: -90, swLng: -180, neLat: 90, neLng: 180 };
/** selectVisible에서 특정 밥자리로 좁히지 않는다는 뜻 (id는 1부터) */
const ANY_SPOT = 0;

@Injectable()
export class FeedingSpotsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** 남의 밥자리를 볼 수 있나요? nearby와 같은 SQL로 그 밥자리 하나만 찾아요. */
  async isVisibleToNeighbor(viewerId: number, spotId: number): Promise<boolean> {
    const rows = await this.selectVisible(viewerId, spotId, WHOLE_WORLD, 1);
    return rows.length > 0;
  }

  /**
   * 화면 범위 안에서 볼 수 있는 밥자리를 최근 등록순으로 조회해요.
   * 삭제된 밥자리는 내 것도 지도에서 빼고, 숨김 처리된 내 밥자리는 보여요.
   */
  async findVisibleInBounds(
    viewerId: number,
    bounds: MapBounds,
    limit: number,
  ): Promise<SpotPin[]> {
    return this.selectVisible(viewerId, ANY_SPOT, bounds, limit);
  }

  private async selectVisible(
    viewerId: number,
    spotId: number,
    bounds: MapBounds,
    limit: number,
  ): Promise<SpotPin[]> {
    // 급식 SOS는 읽기만 한다(주인은 D). 날짜가 지난 OPEN은 만료 Cron 전이어도 열린 것으로 보지 않는다.
    const today = todayKst();
    const plan = this.prisma.db.raw.sql`
      SELECT s.id, s.lat, s.lng,
        EXISTS (
          SELECT 1
          FROM feeding_sos f
          WHERE f.spot_id = s.id
            AND f.status = 'OPEN'
            AND f.target_date >= ${today}::date
        ) AS has_open_sos
      FROM feeding_spots s
      WHERE s.deleted_at IS NULL
        AND (${spotId} = ${ANY_SPOT} OR s.id = ${spotId})
        AND s.lat BETWEEN ${bounds.swLat}::float8 AND ${bounds.neLat}::float8
        AND s.lng BETWEEN ${bounds.swLng}::float8 AND ${bounds.neLng}::float8
        AND (
          s.author_id = ${viewerId}
          OR (
            s.is_hidden_by_admin = FALSE
            AND EXISTS (SELECT 1 FROM users u WHERE u.id = s.author_id AND u.status = 'ACTIVE')
            AND EXISTS (
              SELECT 1
              FROM user_neighborhoods n
              WHERE n.user_id = ${viewerId}
                AND ST_DWithin(
                  ST_MakePoint(s.lng, s.lat)::geography,
                  ST_MakePoint(n.lng, n.lat)::geography,
                  ${DISTANCE.activityRadiusM}
                )
            )
          )
        )
      ORDER BY s.created_at DESC, s.id DESC
      LIMIT ${limit}`
      .returnsRow({
        id: 'pg/int4@1',
        lat: 'pg/float8@1',
        lng: 'pg/float8@1',
        has_open_sos: 'pg/bool@1',
      })
      .build();

    const rows = await this.prisma.db.query(plan);
    return rows.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, hasOpenSos: r.has_open_sos }));
  }

  /** 밥자리 한 줄. 삭제 · 숨김도 돌려주므로 열람 판단은 부르는 쪽이 해요. */
  async findById(spotId: number): Promise<SpotRow | null> {
    return this.prisma.db.orm.public.FeedingSpot.where({ id: spotId })
      .select(
        'id',
        'authorId',
        'alias',
        'memo',
        'lat',
        'lng',
        'regionName',
        'address',
        'totalFeedCount',
        'isHiddenByAdmin',
        'createdAt',
        'deletedAt',
      )
      .first();
  }

  /** 작성자 닉네임 (users는 읽기만 해요) */
  async findNickname(userId: number): Promise<string | null> {
    const user = await this.prisma.db.orm.public.User.where({ id: userId })
      .select('nickname')
      .first();
    return user?.nickname ?? null;
  }

  /** 지우지 않은 사진의 S3 키 (대표 사진부터) */
  async findImageKeys(spotId: number): Promise<string[]> {
    const rows = await this.prisma.db.orm.public.FeedingSpotImage.where({
      spotId,
      deletedAt: null,
    })
      .orderBy((i) => i.sortOrder.asc())
      .select('imageUrl')
      .all();
    return rows.map((r) => r.imageUrl);
  }

  /** 밥자리 한 줄을 만들고 id를 돌려줘요. */
  async create(tx: Tx, spot: NewSpot): Promise<number> {
    const row = await tx.orm.public.FeedingSpot.create(spot);
    return row.id;
  }

  /** 사진 키를 받은 순서대로 저장해요. sort_order 1이 대표 사진이에요. */
  async createImages(tx: Tx, spotId: number, keys: string[]): Promise<void> {
    for (const [index, imageUrl] of keys.entries()) {
      await tx.orm.public.FeedingSpotImage.create({ spotId, imageUrl, sortOrder: index + 1 });
    }
  }

  async update(
    tx: Tx,
    spotId: number,
    values: { alias: string; memo?: string | null } & Partial<SpotLocation>,
  ): Promise<void> {
    await tx.orm.public.FeedingSpot.where({ id: spotId }).updateAndCount(values);
  }

  /** 지우지 않은 사진의 id와 S3 키 */
  async findImages(tx: Tx, spotId: number): Promise<{ id: number; key: string }[]> {
    const rows = await tx.orm.public.FeedingSpotImage.where({ spotId, deletedAt: null })
      .select('id', 'imageUrl')
      .all();
    return rows.map((r) => ({ id: r.id, key: r.imageUrl }));
  }

  async createImage(tx: Tx, spotId: number, key: string, sortOrder: number): Promise<void> {
    await tx.orm.public.FeedingSpotImage.create({ spotId, imageUrl: key, sortOrder });
  }

  async orderImage(tx: Tx, imageId: number, sortOrder: number): Promise<void> {
    await tx.orm.public.FeedingSpotImage.where({ id: imageId }).updateAndCount({ sortOrder });
  }

  async deleteImage(tx: Tx, imageId: number): Promise<void> {
    await tx.orm.public.FeedingSpotImage.where({ id: imageId }).updateAndCount({
      deletedAt: new Date(),
    });
  }

  /** 삭제 · 수정 전에 밥자리 행을 잠가요. */
  async lockById(
    tx: Tx,
    spotId: number,
  ): Promise<{ authorId: number; deletedAt: Date | null } | null> {
    return tx.orm.public.FeedingSpot.where({ id: spotId })
      .select('authorId', 'deletedAt')
      .forNoKeyUpdate()
      .first();
  }

  /** 작성자의 삭제 전 밥자리를 잠그고 id를 돌려줘요. */
  async lockIdsByAuthor(tx: Tx, authorId: number): Promise<number[]> {
    const rows = await tx.orm.public.FeedingSpot.where({ authorId, deletedAt: null })
      .orderBy((s) => s.id.asc())
      .select('id')
      .forNoKeyUpdate()
      .all();
    return rows.map((r) => r.id);
  }

  /** 진행 중 SOS의 상태. 확인하는 동안 바뀌지 않게 그 행을 잠가요(feeding_sos 주인은 D, 여기서는 읽기만). */
  async lockActiveSosStatus(tx: Tx, spotId: number): Promise<'OPEN' | 'ACCEPTED' | null> {
    const sos = await tx.orm.public.FeedingSos.where({ spotId })
      .where((s) => s.status.in(['OPEN', 'ACCEPTED']))
      .select('status')
      .forNoKeyUpdate()
      .first();
    return (sos?.status as 'OPEN' | 'ACCEPTED' | undefined) ?? null;
  }

  /** 운영자 숨김 칸을 바꿔요. 삭제한 밥자리는 바꾸지 않고 false예요. */
  async setHidden(tx: Tx, spotId: number, hidden: boolean, adminId: number): Promise<boolean> {
    const count = await tx.orm.public.FeedingSpot.where({ id: spotId })
      .where((s) => s.deletedAt.isNull())
      .updateAndCount({
        isHiddenByAdmin: hidden,
        hiddenByAdminId: hidden ? adminId : null,
        hiddenAt: hidden ? new Date() : null,
      });
    return count > 0;
  }

  async markDeleted(tx: Tx, spotId: number): Promise<void> {
    await tx.orm.public.FeedingSpot.where({ id: spotId }).updateAndCount({ deletedAt: new Date() });
  }

  /** 누적 급식 수를 한 번의 UPDATE로 +1 · -1 한다(0 아래로 내려가지 않는다). */
  async updateFeedCount(tx: Tx, spotId: number, delta: 1 | -1): Promise<void> {
    await tx.orm.public.FeedingSpot.where({ id: spotId }).updateAndCount((s, { fns }) => ({
      totalFeedCount:
        delta === 1
          ? fns.raw`${s.totalFeedCount} + 1`.returns('pg/int4@1')
          : fns.raw`GREATEST(${s.totalFeedCount} - 1, 0)`.returns('pg/int4@1'),
    }));
  }
}
