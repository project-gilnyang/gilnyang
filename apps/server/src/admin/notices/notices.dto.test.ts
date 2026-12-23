// 👤 담당: E — 사용자·어드민 공지 요청을 실제 전역 검증 파이프로 검사해요.
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { createValidationPipe } from '../../common/pipes/validation.pipe.js';
import { GetNoticesQueryDto } from '../../notices/dto/get-notices.dto.js';
import { parseNoticeId } from '../../notices/notice-id.js';
import { GetAdminNoticesQueryDto } from './dto/get-notices.dto.js';
import { PatchNoticeDto } from './dto/patch-notices-id.dto.js';
import { PostNoticeDto } from './dto/post-notices.dto.js';

const pipe = createValidationPipe();
const emoji = '👨‍👩‍👧';

describe.each([PostNoticeDto, PatchNoticeDto])('공지 입력 $name', (metatype) => {
  const validate = (value: unknown) => pipe.transform(value, { type: 'body', metatype });

  it('제목 40자와 본문 2000자의 복합 이모지를 허용한다', async () => {
    const input = { title: emoji.repeat(40), content: emoji.repeat(2000) };
    await expect(validate(input)).resolves.toEqual(input);
  });

  it('앞뒤 공백, 개행, HTML처럼 보이는 문자열도 그대로 둔다', async () => {
    const input = { title: ' 공지 ', content: '\n<b>안내</b>\nhttps://example.invalid/ ' };
    await expect(validate(input)).resolves.toEqual(input);
  });

  it.each([
    { title: ' \t\n', content: '안내' },
    { title: '공지', content: '\u3000\n' },
    { title: '', content: '안내' },
    { title: '공지', content: '' },
    { title: emoji.repeat(41), content: '안내' },
    { title: '공지', content: emoji.repeat(2001) },
    { title: '공지' },
    { content: '안내' },
    { title: 1, content: '안내' },
    { title: '공지', content: null },
    { title: '공지', content: '안내', createdByAdminId: 9 },
  ])('잘못된 본문 #%#을 400으로 거부한다', async (input) => {
    await expect(validate(input)).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('공지 목록 쿼리와 상세 ID', () => {
  const user = (input: unknown) =>
    pipe.transform(input, { type: 'query', metatype: GetNoticesQueryDto });
  const admin = (input: unknown) =>
    pipe.transform(input, { type: 'query', metatype: GetAdminNoticesQueryDto });

  it('사용자 커서·최대 50건과 관리자 페이지 번호를 숫자로 변환한다', async () => {
    await expect(user({ cursor: '42', limit: '50' })).resolves.toEqual({ cursor: 42, limit: 50 });
    await expect(admin({ page: '2' })).resolves.toEqual({ page: 2 });
  });

  it.each([
    { limit: '51' },
    { limit: '0' },
    { cursor: '0' },
    { cursor: '2147483648' },
    { cursor: '1.5' },
  ])('사용자 쿼리 #%#을 거부한다', async (input) => {
    await expect(user(input)).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([{ page: '0' }, { page: '1.5' }, { limit: '50' }])(
    '관리자 쿼리 #%#을 거부한다',
    async (input) => {
      await expect(admin(input)).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it('상세는 양의 정수 ID만 허용하고 그 밖에는 404를 낸다', () => {
    expect(parseNoticeId('2147483647')).toBe(2147483647);
    for (const id of ['0', '-1', '1.1', '1e2', 'abc', '2147483648']) {
      expect(() => parseNoticeId(id)).toThrow(NotFoundException);
    }
  });
});
