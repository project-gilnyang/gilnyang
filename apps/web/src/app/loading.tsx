// 담당: E — 화면별 데이터 조회 전 경로 전환용 로딩
import { AppLayout, Skeleton } from '@gilnyang/ui';

import { loading } from './loading.css';

export default function Loading() {
  return (
    <AppLayout>
      <div aria-busy="true" className={loading}>
        <Skeleton width="100%" height={16} />
      </div>
    </AppLayout>
  );
}
