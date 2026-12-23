import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { TokenService } from '../auth/token.service.js';
import type { PostDevLoginAsDto } from './dto/post-login-as.dto.js';
import { isDevLoginAllowed } from '../common/guards/dev-only.js';

// 시드 사용자의 provider 값이에요. 이 사용자만 로그인시켜요.
const DEV_PROVIDER = 'dev';

@Injectable()
export class DevService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async loginAs(dto: PostDevLoginAsDto) {
    //운영중에는 우회 로그인이 통하지 않게 막음
    if (!isDevLoginAllowed()) {
      throw new NotFoundException();
    }
    const users = this.prisma.db.orm.public.User;

    const user =
      dto.userId !== undefined
        ? await users.first({ id: dto.userId, provider: DEV_PROVIDER }) //개발용이므로 provider에 'dev'로 표식
        : await users //유저 아이디가 비어있으면 임시로 만듦
            .where({
              provider: DEV_PROVIDER,
              role: dto.role ?? 'BUTLER',
              status: dto.status ?? 'ACTIVE',
            })
            .orderBy((u) => u.id.asc())
            .first();

    if (!user) {
      throw new NotFoundException(
        '시드 사용자를 찾을 수 없어요. pnpm seed 실행 여부와 userId를 확인해 주세요.',
      );
    }

    const accessToken = this.tokenService.generateUserAccessToken(user.id);
    const refreshToken = this.tokenService.generateUserRefreshToken(user.id);

    return {
      user: { id: user.id, nickname: user.nickname, role: user.role, status: user.status },
      accessToken,
      refreshToken,
    };
  }
}
