// ══════════════════════════════════════════════════════════════
// 👤 담당: B — HTTP 진입점 (공용 업로드)
// 📍 이 파일: apps/server/src/uploads/uploads.controller.ts
// 🔨 상태: 구현 완료 — 가드(M, A, S) 및 @ReqUser() 연결 완료.
// 🔗 협력 및 연결 — uploads.module.ts, uploads.service.ts, dto/post-uploads-images.dto.ts, common/guards/.
// 📚 근거 — 02 §6.1·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { IMAGE_UPLOAD } from '@gilnyang/shared';
import { Body, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import {
  PostUploadsImagesDto,
  PostUploadsImagesResponseDto,
  UPLOAD_PURPOSE,
} from './dto/post-uploads-images.dto.js';
import { UploadsService, type UploadedImageFile } from './uploads.service.js';

@ApiTags('Uploads')
@UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('images')
  @ApiOperation({ summary: '공용 이미지 업로드 (비공개 버킷 S3 키 반환)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary', description: '업로드할 이미지 파일 (최대 20MB)' },
        purpose: {
          type: 'string',
          enum: Object.values(UPLOAD_PURPOSE),
          description: '업로드 용도 (S3 비공개 버킷 경로 접두사 결정)',
        },
      },
    },
  })
  @ApiCreatedResponse({ type: PostUploadsImagesResponseDto })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: IMAGE_UPLOAD.maxOriginalBytes },
    }),
  )
  async uploadImage(
    @ReqUser() user: RequestUser,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body() dto: PostUploadsImagesDto,
  ): Promise<PostUploadsImagesResponseDto> {
    return this.uploadsService.uploadImage(user.id, file, dto);
  }
}
