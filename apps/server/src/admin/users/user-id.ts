import { NotFoundException } from '@nestjs/common';

/**
 * 쿼리에서 유저 아이디를 가져오므로 문자열 상태이다 따라서 넘버로 타입을 바꾸는 과정이 필요
 * 주소의 `:userId`를 숫자로 바꿔요. 양의 정수가 아니거나 DB 정수 범위(INT)를 넘으면 "없는 사용자"로 보고 404예요
 * (`abc`, `0`, `-1`, `1.5`, 아주 큰 수). 어드민 공지의 `parseNoticeId`와 같은 방식이에요.
 */
export function parseUserId(value: string): number {
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) {
    throw new NotFoundException();
  }
  return Number(value);
}
