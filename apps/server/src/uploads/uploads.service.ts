// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (공용 이미지 업로드)
// 📍 이 파일: apps/server/src/uploads/uploads.service.ts
// 🔨 상태: 구현 완료 — 단위 테스트(sharp WebP·EXIF 제거·모킹 S3) 검증 완료.
// 🔗 협력 및 연결 — uploads.controller.ts, s3-storage.service.ts, @gilnyang/shared.
// 📚 근거 — 00 §5.5, 02 §6.1, 06 §2.1, 사용자 결정(공용 업로드 WebP 통일).
// ══════════════════════════════════════════════════════════════

import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';

import { IMAGE_UPLOAD } from '@gilnyang/shared';
import { BadRequestException, Injectable } from '@nestjs/common';
import sharp from 'sharp';

import {
  UPLOAD_PURPOSE,
  type PostUploadsImagesDto,
  type PostUploadsImagesResponseDto,
  type UploadPurpose,
} from './dto/post-uploads-images.dto.js';
import { S3StorageService } from './s3-storage.service.js';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);
const ALLOWED_MIME_TYPES = new Set<string>([...IMAGE_UPLOAD.allowedMimeTypes, 'image/heif']);

const PURPOSE_PREFIX_MAP: Record<UploadPurpose, string> = {
  [UPLOAD_PURPOSE.PROFILE]: 'profile',
  [UPLOAD_PURPOSE.GUARDIAN_EVIDENCE]: 'evidence',
  [UPLOAD_PURPOSE.FEEDING_SPOT]: 'spot',
};

const WEBP_QUALITY = 85;

@Injectable()
export class UploadsService {
  readonly policy = IMAGE_UPLOAD;

  constructor(private readonly s3Storage: S3StorageService) {}

  /**
   * 공용 이미지 업로드:
   * 1) 형식(JPG·PNG·WebP·HEIC) 및 원본 크기(20MB 이하) 검증
   * 2) sharp 회전 보정 + 리사이즈(긴 변 2048px 이하) + EXIF(위치 정보) 제거 + WebP 변환
   * 3) 비공개 버킷 업로드 후 UUID 기반 S3 키 반환
   */
  async uploadImage(
    userId: number,
    file: UploadedImageFile | undefined,
    dto: PostUploadsImagesDto,
  ): Promise<PostUploadsImagesResponseDto> {
    this.validateFile(file);

    const webpBuffer = await this.normalizeToWebp(file.buffer);
    const prefix = PURPOSE_PREFIX_MAP[dto.purpose ?? UPLOAD_PURPOSE.FEEDING_SPOT];
    const key = `private/${prefix}/${userId}/${randomUUID()}.webp`;

    await this.s3Storage.upload({
      visibility: 'private',
      key,
      body: webpBuffer,
      contentType: 'image/webp',
    });

    return { key };
  }

  private validateFile(file: UploadedImageFile | undefined): asserts file is UploadedImageFile {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('업로드할 이미지 파일이 없어요.');
    }

    const actualSize = file.size > 0 ? file.size : file.buffer.length;
    if (actualSize > IMAGE_UPLOAD.maxOriginalBytes) {
      throw new BadRequestException('사진 용량이 너무 커요. 20MB 이하의 사진을 올려 주세요.');
    }

    const mime = file.mimetype.toLowerCase();
    const ext = extname(file.originalname || '').toLowerCase();
    const isMimeAllowed = ALLOWED_MIME_TYPES.has(mime);
    const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);

    // 일부 브라우저는 HEIC 파일의 MIME을 비우거나 application/octet-stream으로 보낸다.
    if (!isMimeAllowed && !isExtAllowed) {
      throw new BadRequestException('지원하지 않는 사진 형식이에요. 다른 사진을 골라 주세요.');
    }
  }

  private async normalizeToWebp(inputBuffer: Buffer): Promise<Buffer> {
    try {
      return await sharp(inputBuffer)
        .rotate()
        .resize({
          width: IMAGE_UPLOAD.resizeLongEdgePx,
          height: IMAGE_UPLOAD.resizeLongEdgePx,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer();
    } catch {
      throw new BadRequestException('이미지를 처리할 수 없어요. 다른 사진을 골라 주세요.');
    }
  }
}
