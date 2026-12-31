// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 업로드 정리 Cron: 고르고 저장하지 않은 사진 지우기
// 📍 이 파일: apps/server/src/storage-cleanup/storage-cleanup.scheduler.ts
// 🔨 상태: 구현(2026-12-31). 사용자 결정, 정책 미개정 — 정책 00 §7은 "Cron 4종 확정"이라 이 Cron이 없어요.
// 🔗 협력 및 연결 — storage-cleanup.repository.ts, uploads/s3-storage.service.ts(listObjectsPage · deleteObjects)
// 📚 근거 — 개인정보 보호법 제21조(필요 없어진 개인정보는 지체 없이 파기), 00 §7(timeZone · server 1개)
//
// 공용 업로더는 사진을 고르는 즉시 S3에 올려요. 골랐다 빼거나 저장하지 않으면 파일만 남아요.
// 매일 04:00 KST(Cron ③ 03:00과 겹치지 않게)에 비공개 버킷의 세 폴더를 훑어,
// 올린 지 24시간이 지났고 DB 어디에도 키가 없는 파일만 지워요.
//
// 지우는 것: 고르고 저장 안 한 사진만(프로필 · 밥자리 · 승급 증빙)
// 지우지 않는 것: DB에 키가 있는 사진 전부. 밥자리 사진은 수정으로 뺀 사진 · 삭제한 밥자리 사진도 이번에는 지우지 않음
//
// 안전장치
// - 운영(NODE_ENV=production)에서만 실행해요. 실행 기록이 CloudWatch(/gilnyang/prod)에 모이고,
//   팀원 로컬 서버가 같은 버킷을 지우지 않게 하려는 거예요.
// - DB 조회가 실패하면 그 폴더에서는 아무것도 지우지 않아요("조회 실패 = 쓰는 곳 없음"으로 보지 않음).
// - 정해진 세 폴더와 업로드 키 모양(`private/{폴더}/{userId}/{이름}.webp`)만 대상으로 해요.
// - 모두 끝나면 `[storage-cleanup] 완료` 로그를 남겨요. 나중에 "이틀 동안 완료 로그 없음" 경보를 붙일 수 있어요.
//
// 알려진 한계: 폼을 24시간 넘게 열어 둔 뒤 저장하면, 저장 때 파일 존재를 확인하지 않아
// 저장은 되지만 사진이 깨져(회색 🐱) 보여요. 승급 증빙이면 어드민에서 반려 후 다시 신청받아요.
//
// 나중에 업로드를 `tmp/` + S3 수명 주기 규칙(방법 2)으로 바꾸면, 이 Cron은 그 폴더를 대상에서 빼거나 없애요.
// ══════════════════════════════════════════════════════════════

import { SERVICE_TIME_ZONE } from '@gilnyang/shared';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';

import type { Env } from '../config/env.validation.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import { StorageCleanupRepository } from './storage-cleanup.repository.js';

/** 정리하는 폴더(비공개 버킷). 업로드 목적(uploads.service.ts PURPOSE_PREFIX_MAP)과 같아요. */
export const CLEANUP_FOLDERS = ['profile', 'spot', 'evidence'] as const;

/** 올린 뒤 이만큼 지난 파일만 지워요. 폼을 작성하는 동안의 업로드를 건드리지 않기 위해서예요. */
export const CLEANUP_MIN_AGE_MS = 24 * 60 * 60 * 1000;

const LOG_PREFIX = '[storage-cleanup]';

/** 업로드가 만드는 키 모양만 받아요. 다른 모양은 손대지 않아요. */
function isUploadKey(folder: string, key: string): boolean {
  return new RegExp(`^private/${folder}/\\d+/[A-Za-z0-9_-]+\\.webp$`).test(key);
}

interface FolderResult {
  checked: number;
  candidates: number;
  deleted: number;
  failed: number;
}

@Injectable()
export class StorageCleanupScheduler {
  private readonly logger = new Logger(StorageCleanupScheduler.name);

  constructor(
    private readonly repository: StorageCleanupRepository,
    private readonly s3Storage: S3StorageService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Cron('0 4 * * *', { timeZone: SERVICE_TIME_ZONE })
  async cleanupUnusedUploads(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) !== 'production') {
      return;
    }
    await this.run(new Date());
  }

  /** 실제 정리. 시험에서 시각을 넘겨 부를 수 있게 나눴어요. 예외를 던지지 않아요. */
  async run(now: Date): Promise<void> {
    const cutoff = now.getTime() - CLEANUP_MIN_AGE_MS;
    const total: FolderResult = { checked: 0, candidates: 0, deleted: 0, failed: 0 };
    const failedFolders: string[] = [];

    for (const folder of CLEANUP_FOLDERS) {
      try {
        const result = await this.cleanupFolder(folder, cutoff);
        total.checked += result.checked;
        total.candidates += result.candidates;
        total.deleted += result.deleted;
        total.failed += result.failed;
      } catch (error) {
        failedFolders.push(folder);
        this.logger.error(
          `${LOG_PREFIX} 실패 — ${folder} 폴더를 정리하지 못했어요: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const summary = `확인 ${total.checked} · 대상 ${total.candidates} · 삭제 ${total.deleted} · 실패 ${total.failed}`;
    if (failedFolders.length > 0) {
      this.logger.error(`${LOG_PREFIX} 일부 실패 (${failedFolders.join(', ')}) — ${summary}`);
      return;
    }
    if (total.failed > 0) {
      this.logger.warn(`${LOG_PREFIX} 완료(일부 파일 삭제 실패, 다음 날 다시 시도) — ${summary}`);
      return;
    }
    this.logger.log(`${LOG_PREFIX} 완료 — ${summary}`);
  }

  /** 한 폴더를 한 쪽(최대 1,000개)씩 훑으며 지워요. DB 조회 · S3 목록 오류는 그대로 던져요. */
  private async cleanupFolder(folder: string, cutoff: number): Promise<FolderResult> {
    const result: FolderResult = { checked: 0, candidates: 0, deleted: 0, failed: 0 };
    const prefix = `private/${folder}/`;
    let token: string | undefined;

    do {
      const page = await this.s3Storage.listObjectsPage('private', prefix, token);
      result.checked += page.objects.length;

      const oldKeys = page.objects
        .filter(
          (object) => object.lastModified.getTime() <= cutoff && isUploadKey(folder, object.key),
        )
        .map((object) => object.key);

      if (oldKeys.length > 0) {
        // 조회가 실패하면 여기서 던져져 이 폴더의 나머지는 지우지 않아요.
        const referenced = await this.repository.findReferencedKeys(oldKeys);
        const unused = oldKeys.filter((key) => !referenced.has(key));
        result.candidates += unused.length;
        if (unused.length > 0) {
          const failed = await this.s3Storage.deleteObjects('private', unused);
          result.failed += failed.length;
          result.deleted += unused.length - failed.length;
        }
      }

      token = page.nextToken;
    } while (token);

    return result;
  }
}
