// ══════════════════════════════════════════════════════════════
// 👤 담당: B — S3 공개/비공개 버킷 저장·삭제·서명 URL 생성 인프라
// 📍 이 파일: apps/server/src/uploads/s3-storage.service.ts
// 🔨 상태: 구현 완료 — 단위 테스트 검증, 실제 AWS S3 연동은 배포/SSM 환경변수 연결 후 검증.
// 🔗 협력 및 연결 — image-url.service.ts, uploads.service.ts, cat-analyses/, Cron ④.
// 📚 근거 — 02 §6.1·§6.4·§10, 08 §4, apps/server/.env.example.
// ══════════════════════════════════════════════════════════════

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, InternalServerErrorException } from '@nestjs/common';

export type BucketVisibility = 'public' | 'private';

export interface S3UploadInput {
  visibility: BucketVisibility;
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}

const S3_DELETE_BATCH_SIZE = 1000;

/**
 * S3 공개/비공개 버킷 접근 계층.
 * - 인증은 EC2 IAM Role(기본 AWS 자격 증명 체인)을 사용한다.
 * - private 버킷: 공용 업로드(프로필·증빙·밥자리), 도감 원본
 * - public 버킷: 누끼(cutout), AI 아트/본문 배경
 */
@Injectable()
export class S3StorageService {
  private readonly client: S3Client;

  constructor() {
    const region = process.env.AWS_REGION || 'ap-northeast-2';
    this.client = new S3Client({ region });
  }

  private getBucketName(visibility: BucketVisibility): string {
    const envKey = visibility === 'public' ? 'S3_PUBLIC_BUCKET' : 'S3_PRIVATE_BUCKET';
    const bucket = process.env[envKey]?.trim();
    if (!bucket) {
      throw new InternalServerErrorException(`${envKey} environment variable is not configured`);
    }
    return bucket;
  }

  async upload(input: S3UploadInput): Promise<string> {
    const bucket = this.getBucketName(input.visibility);

    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        ...(input.cacheControl ? { CacheControl: input.cacheControl } : {}),
      }),
    );

    return input.key;
  }

  async deleteObjects(visibility: BucketVisibility, keys: string[]): Promise<void> {
    if (keys.length === 0) {
      return;
    }

    const bucket = this.getBucketName(visibility);

    for (let i = 0; i < keys.length; i += S3_DELETE_BATCH_SIZE) {
      const chunk = keys.slice(i, i + S3_DELETE_BATCH_SIZE);
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: chunk.map((key) => ({ Key: key })),
            Quiet: true,
          },
        }),
      );
    }
  }

  async getPresignedGetUrl(key: string, expiresInSeconds: number): Promise<string> {
    const bucket = this.getBucketName('private');

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
  }
}
