// ══════════════════════════════════════════════════════════════
// 👤 담당: B — HTTP 진입점 (AI 분석 시작 · 폴링 · 취소)
// 📍 이 파일: apps/server/src/cat-analyses/cat-analyses.controller.ts
// 🔨 상태: 구현 완료 — 가드(M, A, S) 및 @ReqUser() 연결 완료.
// 🔗 협력 및 연결 — cat-analyses.module.ts, cat-analyses.service.ts, common/guards/.
// 📚 근거 — 02 §6.2·§6.3·§8, 06 §2.1.
// ══════════════════════════════════════════════════════════════

import { IMAGE_UPLOAD } from '@gilnyang/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ReqUser, type RequestUser } from '../common/decorators/req-user.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';
import { MaintenanceGuard } from '../common/guards/maintenance.guard.js';
import { SuspendedUserGuard } from '../common/guards/suspended-user.guard.js';
import type { UploadedImageFile } from '../uploads/uploads.service.js';
import { CatAnalysesService } from './cat-analyses.service.js';
import { GetCatAnalysisResponseDto } from './dto/get-cat-analyses-analysisid.dto.js';
import { PostCatAnalysisCancelResponseDto } from './dto/post-cat-analyses-analysisid-cancel.dto.js';
import { PostCatAnalysesDto, PostCatAnalysesResponseDto } from './dto/post-cat-analyses.dto.js';

@ApiTags('CatAnalyses')
@Controller('cat-analyses')
export class CatAnalysesController {
  constructor(private readonly catAnalysesService: CatAnalysesService) {}

  @Post()
  @UseGuards(MaintenanceGuard, AuthGuard, SuspendedUserGuard)
  @ApiOperation({ summary: '도감 사진 AI 분석 시작 (1시간 유효, 파일 필드 file, 20MB 초과 413)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'isFieldVerified'],
      properties: {
        file: { type: 'string', format: 'binary', description: '고양이 사진 파일 (최대 20MB)' },
        isFieldVerified: {
          type: 'boolean',
          description: '현장인증 여부 (카메라 직접 촬영이면 true)',
        },
        takenMonth: {
          type: 'integer',
          minimum: 1,
          maximum: 12,
          description: 'EXIF에서 추출한 촬영 월(1~12). 미저장, AI 배경 계절 프롬프트에만 사용',
        },
      },
    },
  })
  @ApiCreatedResponse({ type: PostCatAnalysesResponseDto })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: IMAGE_UPLOAD.maxOriginalBytes },
    }),
  )
  async startAnalysis(
    @ReqUser() user: RequestUser,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body() dto: PostCatAnalysesDto,
  ): Promise<PostCatAnalysesResponseDto> {
    return this.catAnalysesService.startAnalysis(user.id, file, dto);
  }

  @Get(':analysisId')
  @UseGuards(MaintenanceGuard, AuthGuard)
  @ApiOperation({ summary: 'AI 분석 진행 상태 및 결과 폴링' })
  @ApiOkResponse({ type: GetCatAnalysisResponseDto })
  async getAnalysis(
    @ReqUser() user: RequestUser,
    @Param('analysisId', ParseUUIDPipe) analysisId: string,
  ): Promise<GetCatAnalysisResponseDto> {
    return this.catAnalysesService.getAnalysis(user.id, analysisId);
  }

  @Post(':analysisId/cancel')
  @HttpCode(200)
  @UseGuards(MaintenanceGuard, AuthGuard)
  @ApiOperation({ summary: 'AI 분석 취소하고 돌아가기' })
  @ApiOkResponse({ type: PostCatAnalysisCancelResponseDto })
  async cancelAnalysis(
    @ReqUser() user: RequestUser,
    @Param('analysisId', ParseUUIDPipe) analysisId: string,
  ): Promise<PostCatAnalysisCancelResponseDto> {
    return this.catAnalysesService.cancelAnalysis(user.id, analysisId);
  }
}
