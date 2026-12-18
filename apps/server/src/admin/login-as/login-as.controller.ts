import { Controller, HttpCode, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CookieService } from '../../auth/cookie.service.js';
import { AdminDevService } from './login-as.service.js';

// POST /api/admin/v1/dev/login-as (개발용, 01 §6.1)
@Controller('dev')
export class AdminDevController {
  constructor(
    private readonly adminDevService: AdminDevService,
    private readonly cookieService: CookieService,
  ) {}

  @Post('login-as')
  @HttpCode(200)
  async loginAs(@Res({ passthrough: true }) res: Response) {
    const { id, accessToken } = await this.adminDevService.loginAs();
    this.cookieService.setAdminCookies(res, { accessToken });

    return { id };
  }
}
