import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

//우회 로그인시 user가 갖는 속성과 타입
export class PostDevLoginAsDto {
  @IsOptional()
  @IsIn(['BUTLER', 'GUARDIAN_BUTLER'])
  role?: 'BUTLER' | 'GUARDIAN_BUTLER';

  @IsOptional()
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status?: 'ACTIVE' | 'SUSPENDED';

  @IsOptional()
  @IsInt()
  @Min(1)
  userId?: number;
}
