// 담당 E · 주소가 바뀌면 새 이미지에서 loading부터 시작한다.
export type ImageStatus = 'loading' | 'loaded' | 'failed';

export function getImageState(src: string | null | undefined, status: ImageStatus) {
  const source = status === 'failed' ? null : src?.trim() || null;
  return { source, showBackground: !source || status !== 'loaded' };
}

/** complete는 로딩 실패 때도 true이므로 실제 이미지 너비를 함께 본다. */
export function readImageStatus(
  image: Pick<HTMLImageElement, 'complete' | 'naturalWidth'>,
): ImageStatus {
  if (!image.complete) return 'loading';
  return image.naturalWidth > 0 ? 'loaded' : 'failed';
}
