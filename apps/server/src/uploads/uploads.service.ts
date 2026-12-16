// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 비즈니스 정책 (공용 이미지 업로드)
// 📍 이 파일: apps/server/src/uploads/uploads.service.ts
// 🔨 상태: Level 2 스텁 — sharp(EXIF 제거·2048px 리사이즈) + S3 업로드 구현 필요.
// 🔗 협력 및 연결 — uploads.controller.ts, s3-storage.service.ts, @gilnyang/shared.
// 📚 근거 — 00 §5.5, 02 §6.1, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { Injectable, NotImplementedException } from '@nestjs/common';
import { IMAGE_UPLOAD } from '@gilnyang/shared';

import { S3StorageService } from './s3-storage.service.js';
import type {
  PostUploadsImagesDto,
  PostUploadsImagesResponseDto,
} from './dto/post-uploads-images.dto.js';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class UploadsService {
  readonly policy = IMAGE_UPLOAD;

  constructor(private readonly s3Storage: S3StorageService) {}

  /**
   * 공용 이미지 업로드:
   * 1) 형식(JPG·PNG·WebP·HEIC) 및 원본 크기(20MB 이하) 검증
   * 2) sharp 리사이즈(긴 변 2048px 이하) + EXIF(위치 정보) 제거 + JPG 정규화
   * 3) 비공개 버킷 업로드 후 S3 키 반환
   */
  async uploadImage(
    userId: number,
    file: UploadedImageFile | undefined,
    dto: PostUploadsImagesDto,
  ): Promise<PostUploadsImagesResponseDto> {
    void [userId, file, dto];
    throw new NotImplementedException('UploadsService.uploadImage is not implemented yet');
  }
}
