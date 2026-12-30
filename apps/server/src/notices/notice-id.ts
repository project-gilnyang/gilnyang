// 👤 담당: E — 공지 ID는 PostgreSQL int4 양수예요. 잘못된 상세 링크도 ㉟로 연결해요.
import { NotFoundException } from '@nestjs/common';

export function parseNoticeId(value: string): number {
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) {
    throw new NotFoundException();
  }
  return Number(value);
}
