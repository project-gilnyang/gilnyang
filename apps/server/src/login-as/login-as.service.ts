import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { TokenService } from '../auth/token.service.js';
import type { PostDevLoginAsDto } from './dto/post-login-as.dto.js';
import { isStubAllowed } from '../common/guards/dev-user.js';

// 시드 사용자의 provider 값이에요. 이 사용자만 로그인시켜요.
const DEV_PROVIDER = 'dev';

@Injectable()
export class DevService {
  // TODO 1: PrismaService, TokenService를 주입받으세요. (private readonly)
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async loginAs(dto: PostDevLoginAsDto) {
    if (!isStubAllowed()) {
      throw new NotFoundException();
    }
    const users = this.prisma.db.orm.public.User;

    // TODO 2: 로그인시킬 시드 사용자를 찾아 변수 user에 담으세요.
    //   dto.userId가 있으면 → id가 같고 provider가 'dev'인 사용자
    //   없으면 → provider 'dev', role(기본 'BUTLER'), status(기본 'ACTIVE')인 사용자 중 id가 가장 작은 1명
    const user =
      dto.userId !== undefined
        ? await users.first({ id: dto.userId, provider: DEV_PROVIDER })
        : await users
            .where({
              provider: DEV_PROVIDER,
              role: dto.role ?? 'BUTLER',
              status: dto.status ?? 'ACTIVE',
            })
            .orderBy((u) => u.id.asc())
            .first();

    // TODO 3: user가 없으면 NotFoundException을 던지세요.
    //   메시지 예: '시드 사용자를 찾을 수 없어요. pnpm seed를 실행했는지 확인해 주세요.'
    if (!user) {
      throw new NotFoundException();
    }

    // TODO 4: 토큰 2개를 만드세요. (TokenService의 generateUserAccessToken, generateUserRefreshToken, 인자는 user.id)
    const accessToken = this.tokenService.generateUserAccessToken(user.id);
    const refreshToken = this.tokenService.generateUserRefreshToken(user.id);

    // TODO 5: { user: { id, nickname, role, status }, accessToken, refreshToken }을 반환하세요.
    return {
      user: { id: user.id, nickname: user.nickname, role: user.role, status: user.status },
      accessToken,
      refreshToken,
    };
  }
}
