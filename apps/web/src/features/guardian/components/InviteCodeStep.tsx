'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 초대 코드 단계 본문 (승급 A Step 3 · 위저드 Step 3 공용)
// 📍 이 파일: apps/web/src/features/guardian/components/InviteCodeStep.tsx
// 🔨 상태: 구현(2026-12-24) — 입력 → `인증하기`(코드 확인, 사용하지 않음) → 발급자 카드.
//    확인한 뒤 코드를 고치면 확인 결과가 지워지고 다시 `인증하기`를 눌러야 해요(D 결정, 정책에 없음).
// 📚 정책 04 §6.14 · §6.15 · Figma `㉘` 98:75 · `㉙` 98:96 · `㉚` 98:117
// ══════════════════════════════════════════════════════════════
import type { InviteIssuerType } from '@gilnyang/api/user';
import { Button } from '@gilnyang/ui';

import { useCheckInviteCode } from '../hooks/useGuardian';
import { usePromotionStore } from '../promotion-store';
import * as styles from './InviteCodeStep.css';
import { StepIntro } from './StepLayout';

/** `GN-XXXX-XXXX` 13자. 하이픈 없이 8자만 넣어도 돼요(서버 · 공용 함수가 정리). */
const CODE_INPUT_MAX = 13;

export function InviteCodeStep() {
  const codeInput = usePromotionStore((state) => state.codeInput);
  const setCodeInput = usePromotionStore((state) => state.setCodeInput);
  const checked = usePromotionStore((state) => state.checked);
  const codeError = usePromotionStore((state) => state.codeError);
  const { canCheck, check, isPending } = useCheckInviteCode();

  const inputState = checked ? 'success' : codeError ? 'error' : 'idle';

  return (
    <>
      <StepIntro
        title="🔑 수호집사 초대 코드 입력"
        text="기존 수호집사님께 전달받으신 8자리 초대 코드를 입력해 주세요."
      />

      <div className={styles.field}>
        <input
          className={styles.input({ state: inputState })}
          value={codeInput}
          onChange={(event) => setCodeInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) check();
          }}
          placeholder="초대 코드 8자리"
          maxLength={CODE_INPUT_MAX}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          aria-label="초대 코드"
          aria-invalid={codeError ? true : undefined}
          aria-describedby="invite-code-helper"
        />
        <p
          id="invite-code-helper"
          className={styles.helper({ tone: checked ? 'success' : codeError ? 'error' : 'muted' })}
          role={codeError ? 'alert' : undefined}
        >
          {checked
            ? '✓  유효한 초대 코드예요.'
            : (codeError ?? '코드 8자리를 모두 입력하면 인증할 수 있어요.')}
        </p>
      </div>

      {checked ? (
        // 다시 누를 일이 없어 동작은 없지만, Figma처럼 초록 바탕으로 보여 줘요.
        <Button variant="positive" size="lg" fullWidth aria-disabled tabIndex={-1}>
          인증완료 ✓
        </Button>
      ) : (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canCheck}
          loading={isPending}
          loadingText="확인 중"
          onClick={check}
        >
          인증하기
        </Button>
      )}

      {checked && (
        <div className={styles.issuerCard}>
          <p className={styles.issuerRow}>
            <span className={styles.issuerName}>
              {issuerLabel(checked.issuerType, checked.issuerNickname)}
            </span>
            <span className={styles.issuerSuffix}> 님의 초대장 확인 완료!</span>
          </p>
          <p className={styles.issuerText}>이 코드로 수호집사 자격을 부여받아요.</p>
        </div>
      )}
    </>
  );
}

/** 발급자 표시: 회원은 `@닉네임`, 운영자 코드는 `운영자`, 탈퇴한 발급자는 `탈퇴한 사용자` */
function issuerLabel(type: InviteIssuerType, nickname: string): string {
  if (type === 'ADMIN') return '운영자';
  if (type === 'WITHDRAWN') return '탈퇴한 사용자';
  return `@${nickname}`;
}
