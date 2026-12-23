// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 요청·응답 DTO
// 📍 이 파일: apps/server/src/admin/auth/dto/post-auth-login.dto.ts
// 🔨 상태: 구현(2026-12-23)
// 🔗 협력 및 연결 — get-auth-me.dto.ts, post-auth-logout.dto.ts, auth.controller.ts.
// 📚 근거 — 01 §7.1(어드민 로그인 `A1`), 06 §8.2.
// ══════════════════════════════════════════════════════════════
//
// POST /api/admin/v1/auth/login | 가드 요청 제한
// 로그인 (`이메일 또는 비밀번호가 맞지 않아요.`)
//
// 길이는 DB(admins.email VARCHAR(120))와 bcrypt(72바이트까지만 읽음) 기준으로 넉넉히 막기만 해요.
// 이메일 형식은 여기서 따지지 않아요. 형식이 틀리면 "없는 이메일"과 똑같이 로그인 실패(401)로 처리해서
// 계정이 있는지 없는지 응답으로 구분되지 않게 해요.
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PostAdminLoginDto {
  @ApiProperty({ description: '운영자 이메일(앞뒤 공백은 지워요)', maxLength: 120 })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  email: string;

  @ApiProperty({ description: '비밀번호', maxLength: 128 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}

export class PostAdminLoginResponseDto {
  @ApiProperty({ description: '로그인한 운영자 id' })
  id: number;
}
