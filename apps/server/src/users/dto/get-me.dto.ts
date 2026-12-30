// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/users/dto/get-me.dto.ts
// 🔨 상태: 구현(2026-12-19)
// 🔗 협력 및 연결 — delete-users-me.dto.ts, patch-me-profile.dto.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// GET /api/v1/me | 가드 M, A, S
// 내 정보 + 최근 승급 신청 상태 (`MY1`~`MY4`)
// 응답 모양은 정책 01 §8.3. 요청 본문이 없어 class-validator는 쓰지 않는다.

import { ApiProperty } from '@nestjs/swagger';

// 최근 승급 신청 요약. 신청이 없으면 응답의 latestApplication은 null.
export class LatestApplicationDto {
  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'REJECTED'], example: 'PENDING' })
  status: 'PENDING' | 'APPROVED' | 'REJECTED';

  @ApiProperty({ example: '2026-12-01T10:00:00+09:00' })
  createdAt: string;
}

export class GetMeResponseDto {
  @ApiProperty({ example: 42 })
  id: number;

  @ApiProperty({ example: '졸린고등어' })
  nickname: string;

  // 비공개 S3 키를 5분짜리 서명 URL로 바꾼 값. 사진이 없으면 null(프론트가 기본 이미지 🐱를 보여 줌).
  @ApiProperty({ nullable: true, type: String, example: 'https://(서명 URL, 5분 유효)' })
  profileImageUrl: string | null;

  @ApiProperty({ example: 'KAKAO' })
  provider: string;

  @ApiProperty({ enum: ['BUTLER', 'GUARDIAN_BUTLER'], example: 'BUTLER' })
  role: 'BUTLER' | 'GUARDIAN_BUTLER';

  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED', 'WITHDRAWN'], example: 'ACTIVE' })
  status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';

  @ApiProperty({ nullable: true, type: () => LatestApplicationDto })
  latestApplication: LatestApplicationDto | null;

  // 알림 받기 스위치(users.push_enabled). 알림 설정 화면(`MY11`)의 토글 처음 값에 써요.
  // 푸시를 실제로 받으려면 이 값이 true이고 이 브라우저의 구독도 있어야 해서, 구독 여부는 프론트가 브라우저에서 확인해요.
  // 정책 01 §8.3에 없는 필드예요(2026-12-30 사용자 결정, 정책 미개정).
  @ApiProperty({ example: true })
  pushEnabled: boolean;
}
