// 담당: E — 웹 앱 설치 정보. manifest에는 CSS 변수 대신 토큰의 원본 값을 사용한다.
import type { MetadataRoute } from 'next';

import { colors } from '@gilnyang/theme';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '길냥',
    short_name: '길냥',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'ko-KR',
    theme_color: colors.bg.brandSolid,
    background_color: colors.bg.layerDefault,
    // 전용 앱 아이콘(192·512·maskable·apple-touch) 준비 후 연결
  };
}
