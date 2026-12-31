// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 업로드 정리 Cron이 쓰는 DB 조회(어떤 사진 키가 쓰이고 있나)
// 📍 이 파일: apps/server/src/storage-cleanup/storage-cleanup.repository.ts
// 🔨 상태: 구현(2026-12-31)
// 🔗 협력 및 연결 — storage-cleanup.scheduler.ts. 읽기만 하는 테이블: users(A), feeding_spot_images(C), guardian_application_images(D)
// 📚 근거 — 사용자 결정(2026-12-31), 정책 미개정. 00 §6.5(다른 담당 테이블은 읽기만)
// ══════════════════════════════════════════════════════════════

import { Injectable } from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class StorageCleanupRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 받은 키 가운데 DB 어딘가에서 쓰이고 있는 키만 돌려줘요.
   * - users.profile_image_url (프로필 사진)
   * - feeding_spot_images.image_url — `deleted_at`이 찍힌 행도 포함(수정으로 뺀 사진 · 삭제한 밥자리 사진은 이번에 지우지 않음)
   * - guardian_application_images.image_url (승급 증빙)
   * 조회가 실패하면 오류를 그대로 던져요. 호출하는 쪽은 그때 아무것도 지우지 않아요.
   */
  async findReferencedKeys(keys: string[]): Promise<Set<string>> {
    const referenced = new Set<string>();
    if (keys.length === 0) {
      return referenced;
    }
    const orm = this.prisma.db.orm.public;
    const [profiles, spotImages, evidenceImages] = await Promise.all([
      orm.User.where((u) => u.profileImageUrl.in(keys))
        .select('profileImageUrl')
        .all(),
      orm.FeedingSpotImage.where((i) => i.imageUrl.in(keys))
        .select('imageUrl')
        .all(),
      orm.GuardianApplicationImage.where((i) => i.imageUrl.in(keys))
        .select('imageUrl')
        .all(),
    ]);
    for (const row of profiles) if (row.profileImageUrl) referenced.add(row.profileImageUrl);
    for (const row of spotImages) referenced.add(row.imageUrl);
    for (const row of evidenceImages) referenced.add(row.imageUrl);
    return referenced;
  }
}
