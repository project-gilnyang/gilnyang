import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

//요청을 보낸 유저의 타입을 정의한다. -> 등급: 일반 유저 | 수호집사
export type RequestUser = {
  id: number;
  role: 'BUTLER' | 'GUARDIAN_BUTLER';
  status: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
};

//Reques에 .user, .admin을 했을 때 타입을 적어주기위해
//일반 유저와 어드민을 추가하고 각각 맞는 타입을 추가한 것
export type AuthRequest = Request & {
  user?: RequestUser;
  admin?: { id: number };
};

// @ReqUser(): 파라미터에 붙이는 데코레이터로 가드가 요청에 들어있는 해당 파라미터를 꺼내준다.
// 사용 예: upload(@ReqUser() user: RequestUser) { user.id } -> 요청에서 user를 꺼내고 user.id를 꺼낼 수 있다
// createParamDecorator: "매개변수용 데코레이터"를 새로 만드는 NestJS 함수
// 안에 넘긴 함수가 돌려주는 값이 그 매개변수에 들어가요.

// _data: @ReqUser('id')처럼 괄호 안에 넣은 값이에요. 지금은 쓰지 않아서 이름 앞에 _를 붙였어요.
// context: 지금 처리 중인 요청의 정보를 담고 있어요.

// switchToHttp(): HTTP 요청으로 다뤄요 → getRequest(): 요청 객체를 꺼내요 → .user: 사용자 칸만 돌려줘요.
// 가드가 없는 API에서는 .user가 비어 있어서 undefined가 돼요.
export const ReqUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);
