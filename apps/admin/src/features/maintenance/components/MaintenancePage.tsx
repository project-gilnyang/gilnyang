// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 서비스 점검 화면 조합
// 📍 이 파일: apps/admin/src/features/maintenance/components/MaintenancePage.tsx
// 🔨 상태: 구현(2026-12-24) — Figma `A5` `646:811`
// 🔗 협력 및 연결 — hooks/useMaintenance.ts(조회), MaintenanceForm.tsx(폼+미리보기), app/(console)/maintenance/page.tsx
// 📚 근거 — 01 §7.3(`A5`), 05 §4.3(어드민 공통 셸은 `(console)/layout.tsx`가 그려 줘요)
//
// 이 파일이 하는 일
//   머리말(제목·설명)을 그리고, 현재 설정을 불러오는 동안 / 실패했을 때 / 성공했을 때를 나눠 보여 줘요.
//   성공하면 MaintenanceForm에 저장된 값을 넘겨요(폼은 이 값으로 한 번 채워지고, 이후는 입력값을 따라가요).
'use client';

import { Button, Skeleton } from '@gilnyang/ui';

import { LOAD_ERROR, PAGE_DESCRIPTION, PAGE_TITLE } from '../constants';
import { useMaintenance } from '../hooks/useMaintenance';
import { MaintenanceForm } from './MaintenanceForm';
import * as styles from './MaintenancePage.css';

export function MaintenancePage() {
  const { saved, isLoading, isError, isRetrying, retry } = useMaintenance();

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>{PAGE_TITLE}</h1>
        <p className={styles.subtitle}>{PAGE_DESCRIPTION}</p>
      </header>

      {isLoading ? (
        // 불러오는 중: 두 패널 자리를 회색 블록으로 먼저 잡아 두어요.
        <div className={styles.content} aria-busy="true">
          <Skeleton height={440} radius="r4" />
          <Skeleton height={640} radius="r4" />
        </div>
      ) : isError || !saved ? (
        <div className={styles.loadError} role="alert">
          <p className={styles.loadErrorText}>{LOAD_ERROR}</p>
          <Button
            appearance="admin"
            size="md"
            variant="secondary"
            loading={isRetrying}
            onClick={retry}
          >
            다시 시도
          </Button>
        </div>
      ) : (
        <MaintenanceForm saved={saved} />
      )}
    </>
  );
}
