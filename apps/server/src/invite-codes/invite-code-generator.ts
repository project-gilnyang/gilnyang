// 담당 E · 정책 05 §6.8. 입력 허용 범위보다 좁은 발급용 문자 집합이다.
import { randomInt } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export type InviteCodeIssuer =
  | { issuerType: 'ADMIN'; adminId: number; memo: string | null }
  | { issuerType: 'USER'; userId: number };

export function generateInviteCode() {
  const group = () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `GN-${group()}-${group()}`;
}
