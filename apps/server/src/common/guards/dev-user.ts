import { UnauthorizedException } from '@nestjs/common';
import type { PrismaService } from '../../database/prisma.service.js';
import type { RequestUser } from '../decorators/req-user.decorator.js';

//가드 틀에서만 쓰는 임시 사용자. DB에 없는 값이에요.
export const DEV_USER: RequestUser = { id: 1, role: 'BUTLER', status: 'ACTIVE' };

//개발 테스트용 요청 헤더
export const DEV_USER_HEADER = 'x-dev-user-id';

//development·test일 때만 검사 없이 통과시켜요.
export function isStubAllowed(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
}

//테스트 요청할 때 임시 헤더를 넣고 그 헤더에서 사용자의 id, role, status 꺼내오기
export async function resolveDevUser(
  prisma: PrismaService,
  header: string | string[] | undefined,
): Promise<RequestUser> {
  if (!header) {
    return { ...DEV_USER };
  }

  const userId = Number(header);
  if (!Number.isInteger(userId)) {
    throw new UnauthorizedException();
  }

  //테스트 헤더에서 뽑은 id 로 DB에서 조회 후 사용자의 id, role, status를 돌려준다
  const user = await prisma.db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new UnauthorizedException();
  }

  return { id: user.id, role: user.role, status: user.status };
}
