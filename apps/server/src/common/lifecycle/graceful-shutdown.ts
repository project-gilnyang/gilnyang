// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 서버 종료 처리 (graceful shutdown)
// 📍 이 파일: apps/server/src/common/lifecycle/graceful-shutdown.ts
// 🔨 상태: 기본 뼈대 작성(2026-12-15, 사용자 요청) — 종료 신호 처리만 있어요. A 담당자 리뷰 필요.
// 🔗 협력 및 연결 — main.ts(호출), health/health.service.ts(isShuttingDown 사용).
// 📚 근거 — 08 배포(docker compose `stop_grace_period: 30s`, `init: true`).
// ══════════════════════════════════════════════════════════════
//
// 🧭 graceful shutdown이 뭐예요?
//    서버를 "갑자기 끄지 않고 정리하면서 끄는 것"이에요.
//    배포할 때 Docker는 기존 server 컨테이너에 SIGTERM(종료 요청) 신호를 보내요.
//    이때 바로 꺼지면 처리 중이던 요청(예: 급식 완료 저장)이 중간에 끊겨요.
//    그래서 신호를 받으면 아래 순서로 정리한 뒤 꺼져요.
//
// 🔄 종료 순서 (NestJS 12가 enableShutdownHooks로 자동 실행)
//    0. [이 파일] 종료 중 표시 + 25초 안전 타이머 시작
//    1. onModuleDestroy()          — 각 모듈의 정리 훅. ⚠️ 이 시점엔 HTTP 요청이 아직 처리 중일 수 있어요.
//    2. beforeApplicationShutdown() — 종료 직전 훅
//    3. HTTP 서버 닫기              — 새 연결은 받지 않고, 처리 중인 요청은 끝날 때까지 기다려요.
//    4. onApplicationShutdown()    — 모든 요청이 끝난 뒤의 훅.
//                                   👉 DB 연결 끊기(PrismaService)는 여기에 넣어요.
//                                      1번에 넣으면 처리 중인 요청이 DB를 못 써서 실패해요.
//    5. 프로세스 종료 (exit code 0)
//
// ⏱️ 왜 25초 타이머가 있나요?
//    Docker는 SIGTERM 후 30초(stop_grace_period)가 지나면 SIGKILL로 강제 종료해요.
//    SIGKILL은 로그도 못 남기고 즉시 죽어서 원인을 알 수 없어요.
//    그래서 정리가 25초 안에 안 끝나면 우리가 먼저 로그를 남기고 종료 코드 1로 끝내요.
//    (어떤 요청이나 훅이 오래 걸렸는지 로그로 추적할 수 있어요.)
// ══════════════════════════════════════════════════════════════

import { Logger, type INestApplication } from '@nestjs/common';

/** Docker의 stop_grace_period(30초)보다 짧게 잡은 강제 종료 시간 */
const FORCE_EXIT_TIMEOUT_MS = 25_000;

/**
 * 받으면 종료를 시작할 신호.
 * - SIGTERM: Docker가 컨테이너를 멈출 때 보내요 (`docker compose down`, 배포 교체).
 * - SIGINT: 로컬에서 Ctrl+C를 누를 때 보내요.
 */
const SHUTDOWN_SIGNALS = ['SIGTERM', 'SIGINT'] as const;

const logger = new Logger('GracefulShutdown');

// 종료가 시작됐는지 기억하는 값이에요. 서버 프로세스 안에서 하나만 있어요.
let shuttingDown = false;

/**
 * 지금 서버가 종료 중인지 알려 줘요.
 * 헬스 체크가 종료 중에 503을 돌려주는 데 써요.
 */
export function isShuttingDown(): boolean {
  return shuttingDown;
}

/**
 * main.ts에서 앱을 만든 직후, listen() 전에 한 번 호출해요.
 *
 * @example
 *   const app = await NestFactory.create(AppModule);
 *   setupGracefulShutdown(app);
 *   await app.listen(4000, '0.0.0.0');
 */
export function setupGracefulShutdown(app: INestApplication): void {
  // ① 신호를 받은 순간 "종료 중" 표시와 안전 타이머를 먼저 걸어요.
  //    Node는 같은 신호의 리스너를 등록한 순서대로 실행해요.
  //    아래 enableShutdownHooks보다 먼저 등록해야 정리가 시작되기 전에 실행돼요.
  //    once: 한 번만 실행하고 리스너를 지워요. 신호가 두 번 와도 타이머는 하나만 생겨요.
  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => {
      shuttingDown = true;
      logger.log(`${signal} 신호를 받았어요. 처리 중인 요청을 마무리하고 종료할게요.`);

      const timer = setTimeout(() => {
        logger.error(
          `${FORCE_EXIT_TIMEOUT_MS / 1000}초 안에 정리가 끝나지 않아 강제로 종료해요. ` +
            '오래 걸린 요청이나 onModuleDestroy·onApplicationShutdown 훅을 확인해 주세요.',
        );
        process.exit(1);
      }, FORCE_EXIT_TIMEOUT_MS);

      // unref: 이 타이머 때문에 프로세스가 살아 있지 않게 해요.
      // 정리가 일찍 끝나면 타이머를 기다리지 않고 바로 종료돼요.
      timer.unref();
    });
  }

  // ② NestJS 기본 종료 처리를 켜요. 위 "종료 순서" 1~5번을 실행해요.
  //    useProcessExit: 정리가 끝나면 process.exit(0)으로 정상 종료해요.
  //    (끄면 신호를 다시 보내 종료해서 종료 코드가 143이 돼요.)
  app.enableShutdownHooks([...SHUTDOWN_SIGNALS], { useProcessExit: true });
}
