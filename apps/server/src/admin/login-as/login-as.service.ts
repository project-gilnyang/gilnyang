import { Injectable, NotFoundException } from '@nestjs/common';
import { TokenService } from '../../auth/token.service.js';
import { isDevLoginAllowed } from '../../common/guards/dev-only.js';
import { PrismaService } from '../../database/prisma.service.js';

// 개발용 어드민 로그인. 시드 운영자 중 id가 가장 작은 1명으로 로그인시켜요.
@Injectable()
export class AdminDevService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async loginAs() {
    if (!isDevLoginAllowed()) {
      throw new NotFoundException();
    }

    const admin = await this.prisma.db.orm.public.Admin.orderBy((a) => a.id.asc()).first();
    if (!admin) {
      throw new NotFoundException(
        '시드 운영자를 찾을 수 없어요. pnpm seed를 실행했는지 확인해 주세요.',
      );
    }

    const accessToken = this.tokenService.generateAdminAccessToken(admin.id);

    // 이메일은 응답에 넣지 않아요.
    return { id: admin.id, accessToken };
  }
}
