// 첫 로그인 성공 시 운영자 id를 접속기록 미들웨어에 전달하는 통로 (D21)
//
// 왜 필요한가?
// - 접속기록 미들웨어는 가드가 request.admin에 담은 운영자 id를 읽음.
// - 그런데 로그인 요청은 가드를 거치지 않으므로 로그인에 성공해도 request.admin이 비어 있음.
// - 그래서 로그인 서비스가 성공한 운영자 id를 응답 객체의 locals(요청 하나 동안만 쓰는 임시 보관함)에 맡겨 두고,
//   미들웨어가 응답이 끝난 뒤 그 값을 읽음.
//
// req.admin과 res.locals는 뭐가 다른가
// - 둘다 같은 값을 담는다 adminId
// - 사용되는 상황이 다르다 req.admin: 로그인 상태에서 가드를 거치는 요청을 보낼때 req.admin에서 adminId를 가져온다
//                    res.locals: 처음 어드민 로그인을 할때 res.locals에 adminId를 담고 가드로 보낸다
//
// 별도 파일인 이유
// - 로그인 서비스(admin/auth)가 이 파일만 가져오면 되도록, AWS 라이브러리까지 딸려 오는
//   미들웨어·service·sender를 import하지 않게 하려는 것.

import type { Response } from 'express';

// res.locals에서 운영자 id를 담는 칸의 이름. 미들웨어와 로그인 서비스가 같은 이름을 써야 함.
export const ACCESS_LOG_ADMIN_ID_LOCALS_KEY = 'accessLogAdminId';

// 로그인에 성공한 운영자 id를 맡겨 둠. 로그인 서비스가 호출.
// - 접속기록 때문에 로그인이 실패하면 안 되므로 절대 던지지 않음.
//   (시험 등에서 res.locals가 없는 가짜 응답이 와도 로그인은 그대로 진행)
export function setAccessLogAdminId(res: Response, adminId: number): void {
  try {
    res.locals ??= {};
    res.locals[ACCESS_LOG_ADMIN_ID_LOCALS_KEY] = adminId;
  } catch {
    // 기록용 부가 정보이므로 실패해도 무시. id가 비면 기록의 adminId가 null이 될 뿐 로그인에는 영향 없음.
  }
}

// 맡겨 둔 운영자 id를 읽음. 없거나 숫자가 아니면 null. 미들웨어가 호출.
export function getAccessLogAdminId(res: Response): number | null {
  const value: unknown = res.locals?.[ACCESS_LOG_ADMIN_ID_LOCALS_KEY];
  return typeof value === 'number' ? value : null;
}
