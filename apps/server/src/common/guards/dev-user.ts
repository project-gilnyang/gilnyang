import type { RequestUser } from '../decorators/req-user.decorator.js';

//가드 틀에서만 쓰는 임시 사용자. DB에 없는 값이에요.
export const DEV_USER: RequestUser = { id: 1, role: 'BUTLER', status: 'ACTIVE' };

//development·test일 때만 검사 없이 통과시켜요.
export function isStubAllowed(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
}
