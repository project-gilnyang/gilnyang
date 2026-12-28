import assert from 'node:assert/strict';
import { test } from 'node:test';
import { noticeParts } from '../src/features/notices/utils/notice-links.ts';
import { noticeHref, parseNoticeId } from '../src/features/notices/utils/notice-params.ts';

test('공지 ID는 양의 int4 범위만 허용한다', () => {
  for (const id of ['0', '01', '-2', '3.5', 'abc', '2147483648'])
    assert.equal(parseNoticeId(id), null);
  assert.equal(parseNoticeId('2147483647'), 2147483647);
  assert.equal(noticeHref(31), '/notices/31');
});
const url = 'https://gilnyang.com';
const query = 'http://example.com/안내?q=길냥&tab=1#본문';
for (const [input, links] of [
  ['', []],
  [' 일반 본문\n\n  공지 ', []],
  [url, [url]],
  [query, [query]],
  [`안내 (${url}).\n${query}, 확인!`, [url, query]],
  [`(${url}/a(b))`, [url + '/a(b)']],
  ['HTTPS://example.com!', ['HTTPS://example.com']],
  ['javascript:alert(1) data:text/html,foo file:///etc www.example.com', []],
  ['https:// http://? https://:ab', []],
  ['<script>alert(1)</script> <b>본문</b>', []],
  [`<b>${url}</b>`, [url]],
  ['https://[::1]:8080/a', ['https://[::1]:8080/a']],
]) {
  test(`공지 주소 분리 및 원문 보존 ${input}`, () => {
    const parts = noticeParts(input);
    assert.equal(parts.map((part) => part.value).join(''), input);
    assert.deepEqual(
      parts.filter((part) => part.link).map((part) => part.value),
      links,
    );
  });
}
