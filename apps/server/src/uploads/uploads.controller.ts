// ══════════════════════════════════════════════════════════════
// 👤 담당: B — HTTP 진입점 (공용 업로드)
// 📍 이 파일: apps/server/src/uploads/uploads.controller.ts
// 🔨 상태: 구현 완료 — A 가드(M, A, S) 및 ReqUser 데코레이터 구현 후 연결 필요.
// 🔗 협력 및 연결 — uploads.module.ts, uploads.service.ts, dto/post-uploads-images.dto.ts.
// 📚 근거 — 02 §6.1·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { IMAGE_UPLOAD } from '@gilnyang/shared';
import { Body, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  PostUploadsImagesDto,
  PostUploadsImagesResponseDto,
} from './dto/post-uploads-images.dto.js';
import { UploadsService, type UploadedImageFile } from './uploads.service.js';

@ApiTags('Uploads')
// TODO(A): @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('images')
  @ApiOperation({ summary: '공용 이미지 업로드 (비공개 버킷 S3 키 반환)' })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: PostUploadsImagesResponseDto })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: IMAGE_UPLOAD.maxOriginalBytes },
    }),
  )
  async uploadImage(
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body() dto: PostUploadsImagesDto,
  ): Promise<PostUploadsImagesResponseDto> {
    // TODO(A): @ReqUser() 또는 request.user.id 연동
    const userId = 0;
    return this.uploadsService.uploadImage(userId, file, dto);
  }
}
