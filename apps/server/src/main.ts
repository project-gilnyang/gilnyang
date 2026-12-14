// ══════════════════════════════════════════════════════════════
// 👤 담당: A — NestJS bootstrap, Swagger 및 전역 검증
// 📍 이 파일: apps/server/src/main.ts
// 🔨 상태: 미구현 스텁 — 정책 계약에 따른 구현·담당자 테스트 필요.
// 🔗 협력 및 연결 — app.module.ts. (같은 폴더 후보이며 실제 import는 필요한 것만)
// 📚 근거 — 00 공통, 01 담당 정책, 06 API, 07 기술, 08 배포, ERD 중 해당 항목.
//
// 00 §5~7, 06 §1 기준. 미구현 상태에서 요청 허용하지 말 것.
import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

// 임시: 배포 확인용 최소 구현이에요. A 담당자가 app.module.ts · health 모듈의 실제 구현으로 교체해 주세요.
// /health만 응답하고 나머지 주소는 모두 404예요. DB 연결은 확인하지 않아요.
@Controller('health')
class TemporaryHealthController {
  @Get()
  check() {
    return { status: 'ok' };
  }
}

@Module({ controllers: [TemporaryHealthController] })
class TemporaryAppModule {}

async function bootstrap() {
  const app = await NestFactory.create(TemporaryAppModule);
  app.enableShutdownHooks();
  await app.listen(4000, '0.0.0.0');
}

void bootstrap();
