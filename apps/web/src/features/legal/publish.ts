// 담당 E · 약관 본문 공개 스위치 (2026-12-28 사용자 결정, 정책 미개정)
// 시행일(2027-01-27) 전이고 문구를 고치는 중이라 운영 빌드에서는 본문 대신 준비 중 안내만 보여 준다.
// 로컬 개발(`next dev`)에서는 팀 검토를 위해 본문을 그대로 보여 준다.
// 공개할 때: 이 값을 true로 바꾸고, terms · privacy page.tsx의 robots와 sitemap.ts의 두 주소를 되돌린다.
export const LEGAL_CONTENT_PUBLISHED = process.env.NODE_ENV !== 'production';
