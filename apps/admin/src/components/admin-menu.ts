// 담당 E · 정책 05 §6.7. 콘텐츠의 기본 링크는 냥이 카드이며 밥자리도 같은 메뉴에 속한다.
import type { AdminMenuItem } from '@gilnyang/ui';

export const adminMenuItems: readonly (AdminMenuItem & { root?: string })[] = [
  { id: 'guardianApplications', label: '승급 심사', href: '/guardian-applications' },
  { id: 'users', label: '사용자', href: '/users' },
  { id: 'contents', label: '콘텐츠', href: '/contents/cats', root: '/contents' },
  { id: 'inviteCodes', label: '초대 코드', href: '/invite-codes' },
  { id: 'notices', label: '공지', href: '/notices' },
  { id: 'maintenance', label: '서비스 점검', href: '/maintenance' },
];

export function getActiveAdminMenu(pathname: string) {
  const match = adminMenuItems.find(
    ({ href, root = href }) => pathname === root || pathname.startsWith(`${root}/`),
  );
  return match?.id ?? null;
}
