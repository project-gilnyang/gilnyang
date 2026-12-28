// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/users/dto/get-users.dto.ts
// 🔨 상태: 구현(2026-12-26)
// 🔗 협력 및 연결 — get-users-userid.dto.ts, users.controller.ts, users.service.ts
// 📚 근거 — 01 §7.2(`A3`), 06 §8.2, Figma 목록 `645:757`
// ══════════════════════════════════════════════════════════════
//
// GET /api/admin/v1/users | 가드 Adm | 사용자 목록
//
// 이 파일이 하는 일: **목록 요청의 쿼리(역할·상태 필터, 닉네임 검색, 페이지)**를 검사하고, 응답 모양을 정해요.
//   - 필터는 `역할`·`상태` 2개와 닉네임 검색이에요. 모두 선택이고 안 보내면 "전체"예요.
//   - 한 페이지는 20건 고정이에요(어드민 공통 규칙, 01 §7).
//   - 탈퇴한 사용자는 `nickname`·`provider`·`role`이 `null`이에요(화면이 `탈퇴한 사용자`, `-`로 보여 줘요).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** 필터에 쓸 수 있는 역할 값(전체는 "안 보냄"이에요). */
export const ADMIN_USER_ROLES = ['BUTLER', 'GUARDIAN_BUTLER'] as const;
/** 필터에 쓸 수 있는 상태 값(전체는 "안 보냄"이에요). */
export const ADMIN_USER_STATUSES = ['ACTIVE', 'SUSPENDED', 'WITHDRAWN'] as const;

export type AdminUserRole = (typeof ADMIN_USER_ROLES)[number];
export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];

//요청 쿼리 dto
export class GetAdminUsersQueryDto {
  @ApiPropertyOptional({ enum: ADMIN_USER_ROLES, description: '역할 필터 (없으면 전체)' })
  @IsOptional()
  @IsIn(ADMIN_USER_ROLES)
  role?: AdminUserRole;

  @ApiPropertyOptional({ enum: ADMIN_USER_STATUSES, description: '상태 필터 (없으면 전체)' })
  @IsOptional()
  @IsIn(ADMIN_USER_STATUSES)
  status?: AdminUserStatus;

  @ApiPropertyOptional({
    maxLength: 40,
    description:
      '닉네임 검색 (부분 일치, 대소문자 무시). 탈퇴한 사용자는 닉네임이 없어서 검색에 나오지 않아요.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(40) // 닉네임은 최대 10자라 더 긴 검색어는 어차피 결과가 없어요. DB에 긴 값을 보내지 않으려고 막아요.
  q?: string;

  @ApiPropertyOptional({
    default: 1,
    minimum: 1,
    maximum: Number.MAX_SAFE_INTEGER,
    description: '페이지 번호 (20건 고정)',
  })
  @IsOptional()
  @Type(() => Number) //-> number로 타입을 바꿔줌
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  page?: number;
}

//응답 dto
export class AdminUserListItemDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ nullable: true, type: String, description: '탈퇴한 사용자는 null' })
  nickname: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    example: 'naver',
    description: '로그인 수단 코드(naver · kakao · 개발용 dev). 탈퇴하면 파기돼서 null',
  })
  provider: string | null;

  @ApiProperty({ nullable: true, enum: ADMIN_USER_ROLES, description: '탈퇴한 사용자는 null' })
  role: AdminUserRole | null;

  @ApiProperty({ enum: ADMIN_USER_STATUSES })
  status: AdminUserStatus;

  @ApiProperty({ type: String, format: 'date-time', description: '가입일시 (KST)' })
  createdAt: string;

  @ApiProperty({ description: '냥이 카드 수 (삭제한 것은 빼고, 운영자 숨김·정지로 숨김은 포함)' })
  catCount: number;

  @ApiProperty({ description: '밥자리 수 (삭제한 것은 빼고, 운영자 숨김·정지로 숨김은 포함)' })
  spotCount: number;
}

//AdminUserListItemDto에 맞춰 반환한 데이터를 { items: [...], totalCount } 형태로
//한 번더 감싼다
export class GetAdminUsersResponseDto {
  @ApiProperty({ type: [AdminUserListItemDto], description: '최근 가입순' })
  items: AdminUserListItemDto[];

  @ApiProperty({ description: '필터·검색에 맞는 전체 건수' })
  totalCount: number;
}
