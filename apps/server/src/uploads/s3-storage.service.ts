// ══════════════════════════════════════════════════════════════
// 👤 담당: B — S3 공개/비공개 버킷 저장·삭제·서명 URL 생성 인프라
// 📍 이 파일: apps/server/src/uploads/s3-storage.service.ts
// 🔨 상태: 구현 완료 — 단위 테스트 검증, 실제 AWS S3 연동은 배포/SSM 환경변수 연결 후 검증. 목록 한 쪽 조회 listObjectsPage 추가(2026-12-31, D 업로드 정리 Cron이 사용).
// 🔗 협력 및 연결 — image-url.service.ts, uploads.service.ts, cat-analyses/, Cron ④, storage-cleanup/.
// 📚 근거 — 02 §6.1·§6.4·§10, 08 §4, apps/server/.env.example.
// ══════════════════════════════════════════════════════════════

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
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

/** 목록 조회로 받은 파일 하나: 키와 올린 시각(S3 LastModified). */
export interface S3ListedObject {
  key: string;
  lastModified: Date;
}

/** 목록 한 쪽(최대 1,000개). nextToken이 있으면 다음 쪽이 있어요. */
export interface S3ObjectPage {
  objects: S3ListedObject[];
  nextToken?: string;
}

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

  /**
   * 파일을 지우고 **지우지 못한 키**를 돌려준다(모두 지웠으면 빈 배열).
   * S3는 일부 파일만 실패해도 요청 자체는 성공으로 응답하므로 응답의 Errors를 확인해야 한다.
   * 이미 없는 파일은 지운 것으로 본다(S3 동작).
   */
  async deleteObjects(visibility: BucketVisibility, keys: string[]): Promise<string[]> {
    if (keys.length === 0) {
      return [];
    }

    const bucket = this.getBucketName(visibility);
    const failedKeys: string[] = [];

    for (let i = 0; i < keys.length; i += S3_DELETE_BATCH_SIZE) {
      const chunk = keys.slice(i, i + S3_DELETE_BATCH_SIZE);
      const response = await this.client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: chunk.map((key) => ({ Key: key })),
            Quiet: true,
          },
        }),
      );

      const errors = response.Errors ?? [];
      if (errors.some((error) => !error.Key)) {
        // 어떤 파일이 실패했는지 모르면 묶음 전체를 실패로 본다.
        failedKeys.push(...chunk);
      } else {
        failedKeys.push(...errors.flatMap((error) => (error.Key ? [error.Key] : [])));
      }
    }

    return failedKeys;
  }

  /**
   * 폴더처럼 쓰는 접두사(prefix) 아래 파일을 모두 지우고 **지우지 못한 키**를 돌려준다(A 탈퇴가 사용).
   * S3에는 폴더가 없어서 목록을 조회(ListObjectsV2)한 뒤 deleteObjects로 지운다.
   * - 실수로 버킷 전체나 넓은 범위를 지우지 않도록 `/`로 끝나는 접두사만 받는다.
   * - 목록 조회에 `s3:ListBucket` 권한이 필요하다. 권한이 없으면 AWS 오류를 그대로 던진다(호출하는 쪽이 처리).
   */
  async deleteByPrefix(visibility: BucketVisibility, prefix: string): Promise<string[]> {
    if (!prefix.endsWith('/') || prefix.length < 2) {
      throw new Error('deleteByPrefix의 prefix는 "폴더/" 모양이어야 해요.');
    }

    const bucket = this.getBucketName(visibility);
    const failedKeys: string[] = [];
    let continuationToken: string | undefined;

    do {
      //this.client.send(): s3 client 객체로 aws와 통신하는 도구, await를 붙여야됨
      const listed = await this.client.send(
        //ListObjectsV2Command: 파일 목록을 보여달라는 요청 커맨드
        //ContinuationToken: s3가 넣어주는 값을 받는 변수, 책갈피 같은 역할
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );

      //listed.Contents: s3가 돌려주는 정보로 [] 형태로 들어있다
      //이를 flatMap으로 안에 데이터를 꺼낸다 -> 꺼낸 데이터 하나가 objecct가 됨
      //object에 key가 있으면 []안에 추가로 쭉쭉 담음 -> 결과는 사진파일이 있는 키만 쭉 담김
      //예) keys = ['private/profile/42/a.webp', 'private/profile/42/b.webp']
      const keys = (listed.Contents ?? []).flatMap((object) => (object.Key ? [object.Key] : []));
      failedKeys.push(...(await this.deleteObjects(visibility, keys)));

      //책갈피 다음 쪽이 더있나?  있으면 다음 책갈피로 저장  : 없으면 비움
      continuationToken = listed.IsTruncated ? listed.NextContinuationToken : undefined;
    } while (continuationToken); //책갈피가 있으면 진행, 없으면 끝

    return failedKeys;
  }

  /**
   * 접두사 아래 파일 목록을 **한 쪽(최대 1,000개)** 만 돌려준다(D 업로드 정리 Cron이 사용).
   * 다음 쪽을 보려면 받은 nextToken을 continuationToken으로 다시 넘긴다.
   * - deleteByPrefix와 같은 이유로 `/`로 끝나는 접두사만 받는다.
   * - 키나 올린 시각이 없는 항목은 뺀다(정리 대상인지 판단할 수 없어서).
   * - `s3:ListBucket` 권한이 필요하다. 오류는 그대로 던진다(호출하는 쪽이 처리).
   */
  async listObjectsPage(
    visibility: BucketVisibility,
    prefix: string,
    continuationToken?: string,
  ): Promise<S3ObjectPage> {
    if (!prefix.endsWith('/') || prefix.length < 2) {
      throw new Error('listObjectsPage의 prefix는 "폴더/" 모양이어야 해요.');
    }

    const listed = await this.client.send(
      new ListObjectsV2Command({
        Bucket: this.getBucketName(visibility),
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    );

    const objects = (listed.Contents ?? []).flatMap((object) =>
      object.Key && object.LastModified
        ? [{ key: object.Key, lastModified: object.LastModified }]
        : [],
    );
    return {
      objects,
      ...(listed.IsTruncated && listed.NextContinuationToken
        ? { nextToken: listed.NextContinuationToken }
        : {}),
    };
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
