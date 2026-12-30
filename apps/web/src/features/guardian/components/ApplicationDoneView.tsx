'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 승급 B 접수 완료 화면 (동네 1곳 · 2곳)
// 📍 이 파일: apps/web/src/features/guardian/components/ApplicationDoneView.tsx
// 🔨 상태: 구현(2026-12-24) — 신청 직후와, 심사 중에 승급 B로 다시 들어왔을 때 같은 화면이에요(값은 서버 기준).
//    ✕와 하단 버튼 모두 돌봄 탭으로 가요.
// 📚 정책 04 §6.16 · Figma 메모 252:362 · `99:149` · `103:2`
// ══════════════════════════════════════════════════════════════
import type { GuardianApplicationDto } from '@gilnyang/api/user';
import { toKst } from '@gilnyang/shared';
import { Button } from '@gilnyang/ui';

import * as styles from './ApplicationDoneView.css';
import { StepLayout } from './StepLayout';

export interface ApplicationDoneViewProps {
  application: GuardianApplicationDto;
  onBack: () => void;
}

export function ApplicationDoneView({ application, onBack }: ApplicationDoneViewProps) {
  const regions = [...application.neighborhoods].sort((a, b) => a.slot - b.slot);
  const multiple = regions.length > 1;

  return (
    <StepLayout
      leading={{ icon: 'close', onClick: onBack }}
      flush
      footer={
        <Button variant="primary" size="lg" fullWidth onClick={onBack}>
          돌봄 탭으로 돌아가기
        </Button>
      }
    >
      <div className={styles.body}>
        <div className={styles.icon} aria-hidden>
          ⏳
        </div>
        <h2 className={styles.title}>⏳ 수호집사 승급 신청이 접수되었어요.</h2>
        <p className={styles.text}>
          {'관리자 확인 후 영업일 기준 1~2일 이내에\n승급 결과를 알림으로 안내해 드릴게요.'}
        </p>

        <dl className={styles.summary}>
          <div className={styles.row}>
            <dt className={styles.rowLabel}>신청 일시</dt>
            <dd className={styles.rowValue}>
              {toKst(application.createdAt).format('YYYY.MM.DD (ddd)')}
            </dd>
          </div>
          <div className={`${styles.row} ${styles.rowTop}`}>
            <dt className={styles.rowLabel}>신청 활동 동네</dt>
            <dd className={styles.rowValue}>
              {regions.map((region) => (
                <span key={region.slot} className={styles.regionLine}>
                  {multiple && <span className={styles.slotLabel}>{`거점 ${region.slot}  `}</span>}
                  {region.regionName}
                </span>
              ))}
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.rowLabel}>첨부 증빙 사진</dt>
            <dd className={styles.rowValue}>{application.imageCount}장</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.rowLabel}>심사 상태</dt>
            <dd className={styles.rowValue}>
              <span className={styles.statusBadge}>확인 대기 중</span>
            </dd>
          </div>
        </dl>

        <p className={styles.note}>
          {'※  주변에 이미 활동 중인 수호집사님이 있다면\n초대 코드로 즉시 승급할 수 있어요.'}
        </p>
      </div>
    </StepLayout>
  );
}
