// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 담당 간 계약: 비공개 이미지 5분 서명 URL 생성
// 📍 이 파일: apps/server/src/uploads/image-url.service.ts
// 🔨 상태: 구현 완료 — 단위 테스트 검증 필요.
// 🔗 협력 및 연결 — A(프로필), C(밥자리 사진), D(승급 B 증빙), E(어드민 A2 증빙).
// 📚 근거 — 00 §6, 02 §6.1·§9, 08 §4.
// ══════════════════════════════════════════════════════════════

import { BadRequestException, Injectable } from '@nestjs/common';

import { S3StorageService } from './s3-storage.service.js';

/** 비공개 이미지 서명 URL 유효 시간 (초, 5분) */
export const PRIVATE_IMAGE_SIGN_TTL_SECONDS = 300;

const DEFAULT_PUBLIC_CDN_BASE_URL = 'https://img.gilnyang.com';

@Injectable()
export class ImageUrlService {
  constructor(private readonly s3Storage: S3StorageService) {}

  /**
   * [담당 간 계약] 비공개 S3 키를 5분 유효 서명 URL로 변환한다.
   * - 권한 확인은 호출 측(A·C·D·E)의 책임이다.
   * - 반환된 서명 URL은 DB 등에 저장하지 않는다.
   */
  async sign(key: string): Promise<string> {
    const normalizedKey = key.trim().replace(/^\/+/, '');
    if (!normalizedKey) {
      throw new BadRequestException('서명 URL을 발급할 이미지 키가 비어 있어요.');
    }

    return this.s3Storage.getPresignedGetUrl(normalizedKey, PRIVATE_IMAGE_SIGN_TTL_SECONDS);
  }

  /**
   * 공개 버킷 키를 CDN URL(`https://img.gilnyang.com/...`)로 변환한다.
   */
  toPublicUrl(key: string): string {
    const normalizedKey = key.trim().replace(/^\/+/, '');
    if (!normalizedKey) {
      throw new BadRequestException('공개 URL을 생성할 이미지 키가 비어 있어요.');
    }

    const baseUrl = (process.env.IMG_CDN_BASE_URL || DEFAULT_PUBLIC_CDN_BASE_URL).replace(
      /\/+$/,
      '',
    );
    return `${baseUrl}/${normalizedKey}`;
  }
}
