// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 앱 글꼴
// 📍 이 파일: apps/web/src/styles/fonts.ts
// 🔨 상태: Noto Sans KR 불러오기 작성(2026-12-15).
// 🔗 협력 및 연결 — src/app/layout.tsx가 import한다. packages/theme의 `vars.typography.fontFamily`가 아래 CSS 변수를 쓴다.
// 📚 근거 — 00 §4.1·05·07 §3.5(`next/font`로 Noto Sans KR), Figma 변수 `typography/font-family`.
//
// next/font/google은 "빌드할 때" Google Fonts에서 글꼴 파일을 받아 우리 앱 파일로 함께 내보낸다.
// - 사용자 브라우저는 Google 서버가 아니라 우리 도메인에서 글꼴을 받는다(외부 요청·개인정보 전송 없음).
// - 그래서 빌드 환경(로컬·CI·Docker)에는 인터넷 연결이 필요하다.
// - Noto Sans KR은 가변 글꼴이라 weight를 적지 않으면 100~900 굵기를 모두 쓸 수 있다.
// - subsets: 미리 불러올(preload) 글자 범위. 한글 subset 옵션은 없으므로 'latin'만 적는다.
//   한글 글자는 Google이 나눠 둔 조각 파일로 필요할 때 받아진다.
// - display 'swap': 글꼴을 받는 동안 기본 글꼴로 먼저 보여 주고, 받으면 바꾼다(빈 화면 방지).
// - variable: 이 이름의 CSS 변수에 실제 글꼴 이름이 들어간다. theme 패키지는 이 변수를 쓴다.
//   ⚠️ 이 이름을 바꾸면 packages/theme/src/tokens/typography.ts도 함께 바꾼다.
import { Noto_Sans_KR } from 'next/font/google';
import localFont from 'next/font/local';

export const notoSansKr = Noto_Sans_KR({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-noto-sans-kr',
});

// 브랜드 글꼴 Jalnan 2(여기어때 잘난체) — 로고 워드마크 `길냥` 등에 쓴다(2026-12-22).
// - 글꼴 파일은 packages/theme/src/fonts/Jalnan2.otf에 있고, 이 파일 기준 상대 경로로 가리킨다.
// - preload: false — 파일이 약 2.7MB라서 모든 화면에서 미리 받지 않는다. 이 글꼴을 쓰는 글자가 화면에 있을 때만 받아진다.
// - variable: `typography.brandFont`(packages/theme)가 이 변수를 쓴다. ⚠️ 바꾸면 typography.ts도 함께 바꾼다.
export const jalnan2 = localFont({
  src: '../../../../packages/theme/src/fonts/Jalnan2.otf',
  display: 'swap',
  preload: false,
  variable: '--font-jalnan2',
});
