// ══════════════════════════════════════════════════════════════
// 👤 담당: B — S3 공개/비공개 버킷 저장·삭제·서명 URL 생성 인프라
// 📍 이 파일: apps/server/src/uploads/s3-storage.service.ts
// 🔨 상태: Level 2 스텁 — 구현 단계에서 @aws-sdk/client-s3 연동 필요.
// 🔗 협력 및 연결 — image-url.service.ts, uploads.service.ts, cat-analyses/, Cron ④.
// 📚 근거 — 02 §6.1·§6.4·§10, 08 §4.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';

export type BucketVisibility = 'public' | 'private';

export interface S3UploadInput {
  visibility: BucketVisibility;
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}

/**
 * S3 공개/비공개 버킷 접근 계층.
 * - private 버킷: 공용 업로드(프로필·증빙·밥자리), 도감 원본
 * - public 버킷: 누끼(cutout), AI 아트/본문 배경
 */
@Injectable()
export class S3StorageService {
  // TODO(B): S3Client 초기화 (region, publicBucketName, privateBucketName 환경변수 검증 연동)

  async upload(input: S3UploadInput): Promise<string> {
    void input;
    throw new NotImplementedException('S3StorageService.upload is not implemented yet');
  }

  async deleteObjects(visibility: BucketVisibility, keys: string[]): Promise<void> {
    void [visibility, keys];
    throw new NotImplementedException('S3StorageService.deleteObjects is not implemented yet');
  }

  async getPresignedGetUrl(key: string, expiresInSeconds: number): Promise<string> {
    void [key, expiresInSeconds];
    throw new NotImplementedException('S3StorageService.getPresignedGetUrl is not implemented yet');
  }
}
