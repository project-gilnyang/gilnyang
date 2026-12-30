// 담당 E · 생성 스키마의 길이 제한은 설명에만 있다. DTO와 똑같이 공백을 검사하고 원문은 보존한다.
import { countGraphemes, TEXT_LENGTH } from '@gilnyang/shared';
import type { PostNoticeDto } from '@gilnyang/api/admin';

function validText(value: string, range: { min: number; max: number }) {
  if (!/\S/u.test(value)) return false;
  const length = countGraphemes(value);
  return length >= range.min && length <= range.max;
}

export function isValidNotice({ title, content }: PostNoticeDto): boolean {
  return validText(title, TEXT_LENGTH.noticeTitle) && validText(content, TEXT_LENGTH.noticeBody);
}
