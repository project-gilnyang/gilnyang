import { createHash } from 'node:crypto';

//탈퇴한 유저의 provider, socialId(네이버 고유아이디)를 salt로 해시해서 표식을 만들어 붙인다
//DB에 저장해놓고 탈퇴한 유저가 14일 이내(정책)에 재가입 시도를 할 경우 이를 비교하여 가입을 방시한다
export function createRejoinBlockHash(provider: string, socialId: string, salt: string): string {
  return createHash('sha256').update(`${provider}:${socialId}${salt}`).digest('hex');
}
