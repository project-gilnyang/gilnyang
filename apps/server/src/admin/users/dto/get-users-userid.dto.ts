// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/users/dto/get-users-userid.dto.ts
// 🔨 상태: 구현(2026-12-26)
// 🔗 협력 및 연결 — get-users.dto.ts(목록과 같은 역할·상태 값), users.controller.ts, users.service.ts
// 📚 근거 — 01 §7.2(`A3`), 06 §8.2, Figma 상세 `645:906`·탈퇴 상세 `653:730`
// ══════════════════════════════════════════════════════════════
//
// GET /api/admin/v1/users/:userId | 가드 Adm | 사용자 상세
//
// 이 파일이 하는 일: **상세 화면(기본 정보 · 계정 관리 · 초대 코드)**에 필요한 값의 모양을 정해요.
//   - 이메일·실명 같은 개인정보는 없어요(01 §7.2).
//   - 탈퇴한 사용자는 읽기 전용이라 `nickname`·`provider`·`role`·`promotion`이 null이고 `withdrawnAt`·`rejoinAvailableAt`이 채워져요.
//   - 초대 코드는 수호집사에게만 있어요. 코드를 쓴 사람은 알려 주지 않아요(화면 안내문과 같아요).
import { ApiProperty } from '@nestjs/swagger';
import {
  ADMIN_USER_ROLES,
  ADMIN_USER_STATUSES,
  type AdminUserRole,
  type AdminUserStatus,
} from './get-users.dto.js';

/** 승급 행의 종류예요: 신청 없음 · 심사 중 · 반려 · 승급 완료(수호집사). */
export const ADMIN_USER_PROMOTION_KINDS = ['NONE', 'PENDING', 'REJECTED', 'PROMOTED'] as const;
export const ADMIN_USER_PROMOTION_TYPES = ['INVITE_CODE', 'EVIDENCE'] as const;
export const ADMIN_USER_INVITE_CODE_STATUSES = ['UNUSED', 'USED', 'REVOKED'] as const;

export type AdminUserPromotionKind = (typeof ADMIN_USER_PROMOTION_KINDS)[number];
export type AdminUserPromotionType = (typeof ADMIN_USER_PROMOTION_TYPES)[number];
export type AdminUserInviteCodeStatus = (typeof ADMIN_USER_INVITE_CODE_STATUSES)[number];

//승급 신청 정보 관련 dto
export class AdminUserPromotionDto {
  @ApiProperty({
    enum: ADMIN_USER_PROMOTION_KINDS,
    description:
      '집사: NONE(신청 없음) · PENDING(심사 중) · REJECTED(반려) / 수호집사: PROMOTED(승급 완료)',
  })
  kind: AdminUserPromotionKind;

  @ApiProperty({
    nullable: true,
    type: String,
    format: 'date-time',
    description: 'PENDING은 신청일, REJECTED는 반려일, PROMOTED는 승급일 (KST). NONE은 null',
  })
  date: string | null;

  @ApiProperty({
    nullable: true,
    enum: ADMIN_USER_PROMOTION_TYPES,
    description: 'PROMOTED일 때만 승급 방식(초대 코드 · 활동 증빙). 그 밖에는 null',
  })
  type: AdminUserPromotionType | null;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'PENDING일 때만 신청서 id(`승급 심사에서 보기` 링크용). 그 밖에는 null',
  })
  applicationId: number | null;
}

//1개의 초대코드 정보 관련 dto
export class AdminUserInviteCodeDto {
  @ApiProperty({ example: 'GN-4T9H-2WQA' })
  code: string;

  @ApiProperty({ enum: ADMIN_USER_INVITE_CODE_STATUSES })
  status: AdminUserInviteCodeStatus;

  @ApiProperty({ type: String, format: 'date-time', description: '발급일 (KST)' })
  issuedAt: string;

  @ApiProperty({ nullable: true, type: String, format: 'date-time', description: '사용일 (KST)' })
  usedAt: string | null;
}

//모든(3개) 초대코드 정보 관련 dto
export class AdminUserInviteCodesDto {
  @ApiProperty({ description: '평생 발급한 코드 수(화면의 `발급 n/3`의 n)' })
  issuedCount: number;

  @ApiProperty({ type: [AdminUserInviteCodeDto], description: '발급한 순서대로' })
  codes: AdminUserInviteCodeDto[];
}

// 유저 관련된 모든 정보 dto (유저정보, 승급신청, 초대코드, 활동동네, 고양이수, 밥자리수, 정지, 탈퇴)
export class GetAdminUserResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: ADMIN_USER_STATUSES })
  status: AdminUserStatus;

  @ApiProperty({ nullable: true, type: String, description: '탈퇴하면 해제되어 null' })
  nickname: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    example: 'kakao',
    description: '로그인 수단 코드. 탈퇴하면 파기되어 null',
  })
  provider: string | null;

  @ApiProperty({ nullable: true, enum: ADMIN_USER_ROLES, description: '탈퇴한 사용자는 null' })
  role: AdminUserRole | null;

  @ApiProperty({ type: String, format: 'date-time', description: '가입일시 (KST)' })
  createdAt: string;

  @ApiProperty({
    nullable: true,
    type: AdminUserPromotionDto,
    description: '승급 행. 탈퇴한 사용자는 null(화면은 `-`)',
  })
  promotion: AdminUserPromotionDto | null;

  @ApiProperty({
    type: [String],
    description: '활동 동네 이름(칸 순서). 활동 동네가 없거나 탈퇴했으면 빈 배열',
  })
  neighborhoods: string[];

  @ApiProperty({ description: '냥이 카드 수 (삭제한 것은 빼고, 운영자 숨김·정지로 숨김은 포함)' })
  catCount: number;

  @ApiProperty({ description: '밥자리 수 (삭제한 것은 빼고, 운영자 숨김·정지로 숨김은 포함)' })
  spotCount: number;

  @ApiProperty({
    nullable: true,
    type: AdminUserInviteCodesDto,
    description: '수호집사만 값이 있고, 그 밖에는 null',
  })
  inviteCodes: AdminUserInviteCodesDto | null;

  @ApiProperty({ nullable: true, type: String, format: 'date-time', description: '정지일시 (KST)' })
  suspendedAt: string | null;

  @ApiProperty({ nullable: true, type: String, format: 'date-time', description: '탈퇴일시 (KST)' })
  withdrawnAt: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    format: 'date-time',
    description: '재가입 가능일 = 탈퇴일 + 14일 (KST). 탈퇴한 사용자만 값이 있어요.',
  })
  rejoinAvailableAt: string | null;
}
