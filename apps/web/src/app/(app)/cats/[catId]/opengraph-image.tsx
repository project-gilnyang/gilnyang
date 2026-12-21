// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 고양이 상세 공유 미리보기 이미지 (1200×630)
// 📍 이 파일: apps/web/src/app/(app)/cats/[catId]/opengraph-image.tsx
// 📚 근거 — 02 §6.5 (누끼를 놓는 영역), §6.14 (AI 배경 + 누끼 합성, 카드 테두리·글자·배지·원본 사진 금지).
// ══════════════════════════════════════════════════════════════
import { ImageResponse } from 'next/og';
import sharp from 'sharp';

import type { GetCatsCatIdResponseDto } from '@gilnyang/api/user';

import { fetchPublicCat } from '@/features/cats';

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

/** 누끼를 놓는 영역: 가로 44% · 세로 84% (02 §6.5) */
const CUTOUT_WIDTH = Math.round(size.width * 0.44);
const CUTOUT_HEIGHT = Math.round(size.height * 0.84);

const ATTRIBUTE_GRADIENT: Record<GetCatsCatIdResponseDto['attribute'], string> = {
  SUN: 'linear-gradient(155deg, #FFE8A3 0%, #FFB86C 100%)',
  FOREST: 'linear-gradient(155deg, #D9F99D 0%, #6EE7B7 100%)',
  WATER: 'linear-gradient(155deg, #BAE6FD 0%, #60A5FA 100%)',
  MOON: 'linear-gradient(155deg, #DDD6FE 0%, #A78BFA 100%)',
};

interface ImageProps {
  params: Promise<{ catId: string }>;
}

/** next/og(Satori)가 WebP를 지원하지 않아 PNG data URL로 변환한다. */
async function fetchAsPngDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    const pngBuffer = await sharp(Buffer.from(await response.arrayBuffer()))
      .png()
      .toBuffer();
    return `data:image/png;base64,${pngBuffer.toString('base64')}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: ImageProps) {
  const { catId } = await params;
  const cat = await fetchPublicCat(Number(catId));
  const background = cat ? ATTRIBUTE_GRADIENT[cat.attribute] : ATTRIBUTE_GRADIENT.SUN;
  const [artBgSrc, cutoutSrc] = await Promise.all([
    fetchAsPngDataUrl(cat?.artBgUrl),
    fetchAsPngDataUrl(cat?.cutoutImageUrl),
  ]);

  return new ImageResponse(
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: '100%',
        height: '100%',
        alignItems: 'flex-end',
        justifyContent: 'center',
        background,
        overflow: 'hidden',
      }}
    >
      {artBgSrc && (
        <img
          src={artBgSrc}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      )}
      {cutoutSrc && (
        <img
          src={cutoutSrc}
          alt={cat?.name ?? ''}
          style={{
            position: 'relative',
            width: CUTOUT_WIDTH,
            height: CUTOUT_HEIGHT,
            objectFit: 'contain',
            objectPosition: 'center bottom',
          }}
        />
      )}
    </div>,
    {
      ...size,
    },
  );
}
