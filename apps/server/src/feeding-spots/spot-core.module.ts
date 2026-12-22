// ══════════════════════════════════════════════════════════════
// 👤 담당: C — NestJS DI 연결 (leaf module)
// 📍 이 파일: apps/server/src/feeding-spots/spot-core.module.ts
// 🔨 상태: SpotCoreService(canView · changeFeedCount)와 FeedingSpotsRepository 등록·export(2026-12-22).
// 🔗 협력 및 연결 — spot-core.service.ts, feeding-spots.repository.ts, feeding-spots.module.ts
// 📚 근거 — 00 §6.5 #1·#2(순환 방지), 08 §233(feeding-spots/ 안에 둠)
//
// 이 module은 D(FeedingSosModule · CareLogsModule)를 import하지 않는다. 그래야 D가 이 module만 import해도 순환이 생기지 않는다.
// D를 부르는 밥자리 상세 · 삭제는 FeedingSpotsModule에 둔다.
import { Module } from '@nestjs/common';

import { FeedingSpotsRepository } from './feeding-spots.repository.js';
import { SpotCoreService } from './spot-core.service.js';

@Module({
  providers: [SpotCoreService, FeedingSpotsRepository],
  exports: [SpotCoreService, FeedingSpotsRepository],
})
export class SpotCoreModule {}
