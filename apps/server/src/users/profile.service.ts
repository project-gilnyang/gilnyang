// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 프로필(닉네임·사진) 수정
// 📍 이 파일: apps/server/src/users/profile.service.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — users.controller.ts, users.repository.ts, users.service.ts(getMe 재사용), B uploads(S3StorageService)
// 📚 근거 — 01 §3.5·§3.6·§6.4(프로필 수정), 06 #6
//
// PATCH /api/v1/me/profile 의 판단을 맡아요. UsersService와 따로 둔 이유: 다른 담당이 UsersService를
// 만들어 쓰는 곳(승급·초대 코드 등)이 많아서, 생성자에 의존성을 더하지 않으려는 거예요.

import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ERROR_CODE, ERROR_DEFINITIONS, isForbiddenNickname } from '@gilnyang/shared';
import { afterCommit } from '../common/transaction/after-commit.js';
import { PrismaService } from '../database/prisma.service.js';
import { S3StorageService } from '../uploads/s3-storage.service.js';
import type { GetMeResponseDto } from './dto/get-me.dto.js';
import type { PatchMeProfileRequestDto } from './dto/patch-me-profile.dto.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

// 내 프로필 사진 키는 B 업로드가 `private/profile/{userId}/{uuid}.webp`로 만들어요(uploads.service.ts).
// 다른 사람 사진·다른 폴더 키를 못 넣게, 그리고 탈퇴 때 폴더째 지우는 계획(`private/profile/{userId}/`)이
// 빠짐없이 통하도록 이 모양만 받아요.
export function isOwnProfileKey(userId: number, key: string): boolean {
  return new RegExp(`^private/profile/${userId}/[A-Za-z0-9_-]+\\.webp$`).test(key);
}

// 닉네임 UNIQUE 위반인지 알려 줘요(오류 모양은 auth/oauth/oauth-login.service.ts의 getUniqueViolation과 같아요).
//   sqlState '23505' = UNIQUE 위반, constraint 이름 앞부분 uq_users_nickname… = 닉네임
function isNicknameUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { sqlState, constraint } = error as { sqlState?: unknown; constraint?: unknown };
  return (
    sqlState === '23505' &&
    typeof constraint === 'string' &&
    constraint.startsWith('uq_users_nickname')
  );
}

//닉네임 관련 에러 양식 함수
function nicknameUnavailable(): BadRequestException {
  return new BadRequestException({
    code: ERROR_CODE.NICKNAME_UNAVAILABLE,
    message: ERROR_DEFINITIONS.NICKNAME_UNAVAILABLE.message,
  });
}

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: UsersRepository,
    private readonly usersService: UsersService,
    private readonly s3Storage: S3StorageService,
  ) {}

  // 프로필(닉네임·사진) 수정. 바뀐 것만 보내는 부분 수정이고, 결과는 GET /me와 같은 모양으로 돌려줘요.
  //   1) 입력 검사: 둘 다 없으면 400, 금칙어면 400 NICKNAME_UNAVAILABLE, 사진 키가 내 폴더가 아니면 400
  //   2) 한 트랜잭션: 내 행을 잠그고 예전 사진 키를 읽은 뒤 → 값이 있는 칸만 UPDATE
  //   3) 커밋 뒤에 예전 사진 파일을 S3에서 지워요(실패해도 저장은 그대로, 로그만 남겨요).
  //      탈퇴 때 남은 파일을 폴더째 지우는 계획(팀 논의)과 겹치지 않고 보완해요: 평소에 한 장씩 정리해 두는 거예요.
  // 닉네임 중복은 미리 조회하지 않고 DB의 UNIQUE에 맡겨요(동시에 같은 닉네임을 저장해도 한 명만 성공).
  async update(userId: number, dto: PatchMeProfileRequestDto): Promise<GetMeResponseDto> {
    const { nickname, profileImageKey } = dto;

    //수정할 닉네임, 사진을 모두 선택 안했을 때
    if (nickname === undefined && profileImageKey === undefined) {
      throw new BadRequestException('바꿀 닉네임이나 사진을 보내 주세요.');
    }

    //닉네임이 없고 금칙어인 경우
    if (nickname !== undefined && isForbiddenNickname(nickname)) {
      throw nicknameUnavailable();
    }

    //profileImageKey키가 내 키가 아닌경우 (다른 사람이 내 계정의 프로필 사진을 올리는 경우 방어)
    if (typeof profileImageKey === 'string' && !isOwnProfileKey(userId, profileImageKey)) {
      throw new BadRequestException('사진 정보가 올바르지 않아요. 사진을 다시 올려 주세요.');
    }

    try {
      await this.prisma.db.transaction(async (tx) => {
        const current = await this.repository.lockProfile(tx, userId);
        //탈퇴계정인지 확인
        if (!current || current.status === 'WITHDRAWN') {
          throw new NotFoundException('사용자를 찾을 수 없습니다.');
        }

        await this.repository.updateProfile(tx, userId, {
          ...(nickname !== undefined ? { nickname } : {}),
          ...(profileImageKey !== undefined ? { profileImageUrl: profileImageKey } : {}),
        });

        // 사진을 바꾸거나 지웠으면 예전 파일을 정리해요. 같은 키를 다시 보냈으면(변화 없음) 지우지 않아요.
        const oldKey = current.profileImageUrl;
        //아래 조건은 사진을 바꾸는 경우이고 그럴때 예전 파일을 지운다
        if (
          profileImageKey !== undefined &&
          oldKey &&
          oldKey !== profileImageKey &&
          isOwnProfileKey(userId, oldKey)
        ) {
          //위의 트랜잭션 작업이 모두 커밋(완료)되고 아래 aftercommit이 예약된다
          //aftercommit은 예전 사진 키를 deleteObjects()로 삭제하는 예약
          afterCommit(tx, async () => {
            const failed = await this.s3Storage.deleteObjects('private', [oldKey]);
            if (failed.length > 0) {
              this.logger.warn(`예전 프로필 사진을 S3에서 지우지 못했어요: user=${userId}`);
            }
          });
        }
      });
    } catch (error) {
      if (isNicknameUniqueViolation(error)) throw nicknameUnavailable();
      throw error;
    }

    return this.usersService.getMe(userId);
  }
}
