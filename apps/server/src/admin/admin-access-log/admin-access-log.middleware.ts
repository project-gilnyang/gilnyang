// 어드민 API 요청이 끝나는 순간 접속기록 한 줄을 만들어 접수 창구(service)에 넘기는 미들웨어 (D21)
//
// 왜 인터셉터가 아니라 미들웨어인가?
// - 실패한 접속기록도 남겨야하기 때문에 가드, 인터셉터보다 먼저 실행되는 미들웨어로 처리
// - 인터셉터는 가드를 통과한 요청만 볼 수 있음. 가드가 거절한 401(로그인하지 않은 접근 시도),
//   요청 제한 429, 존재하지 않는 주소의 404도 접속 시도이므로 기록해야 함.
//
// 언제 기록하는가?
// - 요청이 들어올 때가 아니라 응답이 끝난 뒤(res 'close' 이벤트). 그래야 최종 상태 코드(오류 필터가 정한 값)와
//   가드가 request에 담은 운영자 id를 알 수 있음.
// - 'finish'가 아니라 'close'를 쓰는 이유: 처리를 마쳤지만 응답을 보내기 전에 클라이언트가 연결을 끊은 요청도
//   실제 조작은 일어났을 수 있음. 'close'는 정상 종료와 연결 끊김 모두에서 한 번 발생함.
//   (연결이 끊긴 요청의 status는 응답이 아직 정해지지 않았다면 기본값 200일 수 있음)

import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';

import type { AuthRequest } from '../../common/decorators/req-user.decorator.js';
import { buildAccessLogEntry } from './admin-access-log.format.js';
import { getAccessLogAdminId } from './admin-access-log.locals.js';
import { AdminAccessLogService } from './admin-access-log.service.js';

@Injectable()
export class AdminAccessLogMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AdminAccessLogMiddleware.name);

  constructor(private readonly service: AdminAccessLogService) {}

  use(req: AuthRequest, res: Response, next: NextFunction): void {
    // 응답이 끝난 뒤 실행할 일을 예약해 두고, 요청은 바로 다음 단계(가드·컨트롤러)로 넘김.
    // once: 이벤트가 처음 일어날 때 한번만 함수를 실행해주는 기능 (같은 응답에서 두 번 기록되지 않게)
    // res.once()를 사용하면 그 안에 들어가는 함수를 예약 등록하게 된다. res가 가진 기능
    // close: 정해진 이벤트 이름 (addEventListner에 쓰는 이벤트 이름 같은거)
    res.once('close', () => {
      // 이벤트 핸들러에서 던져진 오류는 처리되지 않은 예외가 되어 서버가 죽을 수 있으므로
      // 어떤 경우에도 밖으로 던지지 않음.
      try {
        const entry = buildAccessLogEntry({
          now: new Date(),
          // 가드가 담은 운영자 id → 로그인 성공 때 로그인 서비스가 맡겨 둔 id(admin-access-log.locals.ts) → 없으면 null
          adminId: req.admin?.id ?? getAccessLogAdminId(res),
          // trust proxy 설정(main.ts, TRUSTED_PROXY_HOPS)에 따라 Express가 계산한 실제 방문자 IP
          ip: req.ip,
          method: req.method,
          originalUrl: req.originalUrl,
          status: res.statusCode,
        });

        this.service.record(entry);
      } catch (error) {
        this.logger.error('접속기록 생성 실패', error);
      }
    });

    next();
  }
}
