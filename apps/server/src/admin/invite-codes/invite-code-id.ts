// 담당 E · A7 운영자 초대 코드
import { NotFoundException } from '@nestjs/common';

export function parseInviteCodeId(value: string) {
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) throw new NotFoundException();
  return Number(value);
}
