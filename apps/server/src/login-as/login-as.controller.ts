import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CookieService } from '../auth/cookie.service.js';
import { DevService } from './login-as.service.js';
import { PostDevLoginAsDto } from './dto/post-login-as.dto.js';

@Controller('dev')
export class DevController {
  constructor(
    private readonly devService: DevService,
    private readonly cookieService: CookieService,
  ) {}

  @Post('/login-as')
  @HttpCode(200)
  async loginAs(@Body() dto: PostDevLoginAsDto, @Res({ passthrough: true }) res: Response) {
    const { user, accessToken, refreshToken } = await this.devService.loginAs(dto);
    this.cookieService.setUserCookies(res, { accessToken, refreshToken });

    return user;
  }
}
