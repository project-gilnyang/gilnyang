// 담당 E · MY14·MY15 수호집사 초대 코드
import { useGetMeInviteCodes } from '@gilnyang/api/user';

// 계정별 코드이므로 재진입 시 이전 캐시만으로 목록을 표시하지 않는다.
export function useInviteCodes() {
  return useGetMeInviteCodes({ query: { refetchOnMount: 'always', gcTime: 0 } });
}
