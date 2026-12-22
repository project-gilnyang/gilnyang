// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 개발 전용 MonthCalendar 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/month-calendar/page.tsx
// 🔨 상태: development 환경에서만 렌더링.
// ══════════════════════════════════════════════════════════════
import { notFound } from 'next/navigation';

import { MonthCalendarPreviewClient } from './MonthCalendarPreviewClient';

export default function MonthCalendarPreviewPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <MonthCalendarPreviewClient />;
}
