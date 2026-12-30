// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 요청·응답 DTO
// 📍 이 파일: apps/server/src/guardian/dto/neighborhood-input.dto.ts
// 🔨 상태: 구현(2026-12-23). 승급 코드 승급 · 승급 B 신청이 같이 써요. 동네 기준은 법정동, 좌표는 받지 않음(서버가 카카오로 확인).
// 🔗 협력 및 연결 — post-guardian-promote-by-code.dto.ts, post-guardian-applications.dto.ts, neighborhoods(C setInitial)
// 📚 근거 — 04 §8.4 요청 예시(neighborhoods), 03 §6.12(NeighborhoodSearch onConfirm 모양), ERD user_neighborhoods · guardian_application_neighborhoods
//
// C NeighborhoodSearch onConfirm의 { regionCode, regionName }만 받아요. slot은 배열 순서(1, 2)로 정해요.
// regionCode는 C 검색 API가 주는 법정동 코드(카카오 b_code, 숫자 10자리)예요.
// 서버가 C verifyRegion(카카오)으로 다시 확인하고 이름 · 좌표는 카카오 값을 저장해요.
// lat · lng는 받지 않아요 — 보내면 전역 검증 파이프가 400(2026-12-23 사용자 결정, C와 합의).

import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';

export class NeighborhoodInputDto {
  @ApiProperty({ example: '1144012400', description: '법정동 코드(숫자 10자리)' })
  @IsString()
  @Matches(/^\d{10}$/) // region_code VARCHAR(20)에 들어가는 법정동 코드
  regionCode: string;

  @ApiProperty({ example: '마포구 연남동', description: '구 + 동 (카카오 검색어로 써요)' })
  @IsString()
  @Length(1, 60) // region_name VARCHAR(60)
  regionName: string;
}
