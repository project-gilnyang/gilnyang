// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/users/dto/patch-me-profile.dto.ts
// 🔨 상태: 구현(2026-12-29)
// 🔗 협력 및 연결 — users.controller.ts, users.service.ts, get-me.dto.ts(응답은 GET /me와 같은 모양)
// 📚 근거 — 01 §3.5(닉네임 글자 수), §3.6(프로필 사진은 비공개 S3 키), §6.4 프로필 수정, 06 #6
//
// PATCH /api/v1/me/profile | 가드 M, A, S
// 닉네임 2~10자(한글·영문·숫자·밑줄) · 사진. 중복 · 금칙어 → `MY6`
//
// 바뀐 것만 보내요(부분 수정). 둘 다 없으면 서비스가 400을 내요.
//   - nickname을 안 보내면 닉네임은 그대로예요. null은 허용하지 않아요.
//   - profileImageKey를 안 보내면 사진은 그대로, null이면 사진을 지워 기본 이미지(🐱)로 돌려요.
// 이모지 길이는 GraphemeLength로 세요(이모지 1개 = 1자). 허용 글자는 한글·영문·숫자·밑줄뿐이라
// 이모지는 아래 Matches에서 어차피 걸러져요.

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
import { NICKNAME_PATTERN, TEXT_LENGTH } from '@gilnyang/shared';
import { GraphemeLength } from '../../common/decorators/grapheme-length.decorator.js';

export class PatchMeProfileRequestDto {
  @ApiPropertyOptional({
    minLength: TEXT_LENGTH.nickname.min,
    maxLength: TEXT_LENGTH.nickname.max,
    example: '졸린고등어',
    description:
      '새 닉네임 (2~10자, 한글·영문·숫자·밑줄만). 안 보내면 그대로예요. 중복·금칙어는 400 NICKNAME_UNAVAILABLE',
  })
  //닉네임은 안바꾸고 그대로 (undefined): 검사안함, 닉네임을 null: 검사함 -> 다음 검사에서 실패
  //비슷한게 IsOptional()도 있느데 이건 Null도 검증을 건너뛰어서 안됨
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @GraphemeLength(TEXT_LENGTH.nickname.min, TEXT_LENGTH.nickname.max)
  @Matches(NICKNAME_PATTERN, { message: '한글·영문·숫자·밑줄만 쓸 수 있어요' })
  nickname?: string;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: 'private/profile/42/0c9d8d7e-2f61-4d0b-9a55-6a8f2d8b1a11.webp',
    description:
      '업로드 API(POST /uploads/images, purpose=PROFILE)가 돌려준 내 사진 키. 안 보내면 그대로, null이면 사진을 지워요(기본 이미지 🐱)',
  })
  //사진 키 값 검사할때는 null 도 검사를 한다 -> 사진키에 null을 넣으면 이전 사진데이터가 삭제되고 디폴트 사진으로 바뀌기 때문
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(200)
  profileImageKey?: string | null;
}
