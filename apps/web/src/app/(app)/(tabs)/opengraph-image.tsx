// 담당 E · (tabs)의 다른 탭에도 적용되지만 홈 외 탭은 noindex다.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

import { colors } from '@gilnyang/theme';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = '길냥';

export default async function Image() {
  const logo = await readFile(join(process.cwd(), 'public/images/login-logo.png'), 'base64');
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg.layerDefault,
      }}
    >
      <img src={`data:image/png;base64,${logo}`} width={492} height={492} alt="" />
    </div>,
    size,
  );
}
