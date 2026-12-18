import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class PostDevLoginAsDto {
  // TODO 1: role (선택). 'BUTLER' 또는 'GUARDIAN_BUTLER'만 허용
  @IsOptional()
  @IsIn(['BUTLER', 'GUARDIAN_BUTLER'])
  role?: 'BUTLER' | 'GUARDIAN_BUTLER';

  // TODO 2: status (선택). 'ACTIVE' 또는 'SUSPENDED'만 허용
  @IsOptional()
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status?: 'ACTIVE' | 'SUSPENDED';

  // TODO 3: userId (선택). 1 이상의 정수
  @IsOptional()
  @IsInt()
  @Min(1)
  userId?: number;
}
