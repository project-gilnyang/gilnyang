import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getImageState, readImageStatus } from '../src/components/SafeImage/image-state.ts';

test('주소가 없거나 공백뿐이면 이미지 요청을 생략한다', () => {
  for (const src of [null, undefined, '', '   ', '\t\n']) {
    assert.deepEqual(getImageState(src, 'loading'), { source: null, showBackground: true });
  }
});

test('주소 양끝의 공백만 제거하고 경로와 쿼리는 유지한다', () => {
  for (const src of ['/images/길냥 사진.png', 'https://example.org/cat%201.png?v=2&size=80']) {
    assert.equal(getImageState(`  ${src}  `, 'loading').source, src);
  }
});

test('현재 요청이 실패하면 유효한 주소도 대체 화면으로 전환한다', () => {
  assert.deepEqual(getImageState('/cat.png', 'failed'), { source: null, showBackground: true });
});

test('이미지 주소는 유지하면서 로드가 끝나면 회색 배경을 제거한다', () => {
  const source = '/cat.svg';
  assert.deepEqual(getImageState(source, 'loading'), { source, showBackground: true });
  assert.deepEqual(getImageState(source, 'loaded'), { source, showBackground: false });
});

test('읽는 중인 이미지는 실패로 간주하지 않는다', () => {
  assert.equal(readImageStatus({ complete: false, naturalWidth: 0 }), 'loading');
});

test('이벤트 연결 전에 로드된 캐시 이미지는 바로 배경을 제거한다', () => {
  const status = readImageStatus({ complete: true, naturalWidth: 80 });
  assert.deepEqual(getImageState('/cat.svg', status), {
    source: '/cat.svg',
    showBackground: false,
  });
});

test('이벤트 연결 전에 로딩에 실패한 이미지는 회색 대체 화면을 유지한다', () => {
  const status = readImageStatus({ complete: true, naturalWidth: 0 });
  assert.deepEqual(getImageState('/cat.svg', status), { source: null, showBackground: true });
});
