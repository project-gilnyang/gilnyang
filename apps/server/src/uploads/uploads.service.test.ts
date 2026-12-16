// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 업로드 & 서명 URL 단위 테스트
// 📍 이 파일: apps/server/src/uploads/uploads.service.test.ts
// 🔨 상태: node:test 기반 단위 테스트 (S3StorageService 모킹, sharp 실제 동작 검증).
// ══════════════════════════════════════════════════════════════

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

import { UPLOAD_PURPOSE } from './dto/post-uploads-images.dto.js';
import { ImageUrlService, PRIVATE_IMAGE_SIGN_TTL_SECONDS } from './image-url.service.js';
import type { S3StorageService, S3UploadInput } from './s3-storage.service.js';
import { UploadsService } from './uploads.service.js';

function createMockS3Storage() {
  const uploaded: S3UploadInput[] = [];
  const signCalls: Array<{ key: string; expiresInSeconds: number }> = [];

  const mock = {
    async upload(input: S3UploadInput): Promise<string> {
      uploaded.push(input);
      return input.key;
    },
    async getPresignedGetUrl(key: string, expiresInSeconds: number): Promise<string> {
      signCalls.push({ key, expiresInSeconds });
      return `https://s3.mock.local/${key}?ttl=${expiresInSeconds}`;
    },
  } as unknown as S3StorageService;

  return { mock, uploaded, signCalls };
}

describe('UploadsService', () => {
  it('EXIF가 포함된 큰 JPG를 2048px 이하 WebP로 변환해 비공개 버킷에 저장하고 UUID 키를 반환한다', async () => {
    const { mock, uploaded } = createMockS3Storage();
    const service = new UploadsService(mock);

    const jpgWithExif = await sharp({
      create: {
        width: 3000,
        height: 1500,
        channels: 3,
        background: { r: 255, g: 120, b: 0 },
      },
    })
      .withMetadata({ exif: { IFD0: { Make: 'TestCamera' } } })
      .jpeg()
      .toBuffer();

    const result = await service.uploadImage(
      42,
      {
        originalname: '20261216_강남역.jpg',
        mimetype: 'image/jpeg',
        size: jpgWithExif.length,
        buffer: jpgWithExif,
      },
      { purpose: UPLOAD_PURPOSE.FEEDING_SPOT },
    );

    assert.match(result.key, /^private\/spot\/42\/[0-9a-f-]{36}\.webp$/);
    assert.equal(uploaded.length, 1);
    assert.equal(uploaded[0]?.visibility, 'private');
    assert.equal(uploaded[0]?.contentType, 'image/webp');

    const meta = await sharp(uploaded[0]?.body).metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, 2048);
    assert.equal(meta.height, 1024);
    assert.equal(meta.exif, undefined);
  });

  it('브라우저가 HEIC MIME을 비워 보내도 확장자(.heic)로 허용 판단한다', async () => {
    const { mock } = createMockS3Storage();
    const service = new UploadsService(mock);

    const pngBuffer = await sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer();

    const result = await service.uploadImage(
      7,
      {
        originalname: 'IMG_001.HEIC',
        mimetype: 'application/octet-stream',
        size: pngBuffer.length,
        buffer: pngBuffer,
      },
      { purpose: UPLOAD_PURPOSE.PROFILE },
    );

    assert.match(result.key, /^private\/profile\/7\/[0-9a-f-]{36}\.webp$/);
  });

  it('파일이 없거나 지원하지 않는 형식·20MB 초과는 BadRequestException을 던진다', async () => {
    const { mock } = createMockS3Storage();
    const service = new UploadsService(mock);

    await assert.rejects(() => service.uploadImage(1, undefined, {}), BadRequestException);

    await assert.rejects(
      () =>
        service.uploadImage(
          1,
          {
            originalname: 'doc.pdf',
            mimetype: 'application/pdf',
            size: 100,
            buffer: Buffer.from('pdf'),
          },
          {},
        ),
      BadRequestException,
    );

    await assert.rejects(
      () =>
        service.uploadImage(
          1,
          {
            originalname: 'huge.jpg',
            mimetype: 'image/jpeg',
            size: 20 * 1024 * 1024 + 1,
            buffer: Buffer.from([1, 2, 3]),
          },
          {},
        ),
      BadRequestException,
    );
  });
});

describe('ImageUrlService', () => {
  it('비공개 키에 대해 5분(300초) 서명 URL을 발급한다', async () => {
    const { mock, signCalls } = createMockS3Storage();
    const service = new ImageUrlService(mock);

    const url = await service.sign('/private/spot/42/abc.webp');

    assert.equal(signCalls.length, 1);
    assert.deepEqual(signCalls[0], {
      key: 'private/spot/42/abc.webp',
      expiresInSeconds: PRIVATE_IMAGE_SIGN_TTL_SECONDS,
    });
    assert.equal(url, 'https://s3.mock.local/private/spot/42/abc.webp?ttl=300');
  });

  it('빈 키로 서명을 요청하면 BadRequestException을 던진다', async () => {
    const { mock } = createMockS3Storage();
    const service = new ImageUrlService(mock);

    await assert.rejects(() => service.sign('   '), BadRequestException);
  });
});
