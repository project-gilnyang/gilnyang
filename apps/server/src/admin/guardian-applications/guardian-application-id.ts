// 담당 E · 공지와 동일하게 양의 PostgreSQL int4 범위만 허용한다.
import { NotFoundException } from '@nestjs/common';

export function parseApplicationId(value: string): number {
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) throw new NotFoundException();
  return Number(value);
}
