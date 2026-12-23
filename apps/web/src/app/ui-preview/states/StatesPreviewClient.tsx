// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 상태 화면 · useCharLimit 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/states/StatesPreviewClient.tsx
// 🔨 상태: development 전용. 브라우저에서 한글 IME · 붙여넣기 · 커서 · 재시도 연타를 직접 확인하는 화면.
// ══════════════════════════════════════════════════════════════
'use client';

import { type SyntheticEvent, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import Image from 'next/image';
import Link from 'next/link';

import { countGraphemes } from '@gilnyang/shared';
import {
  Button,
  EmptyState,
  ErrorState,
  NotFoundPage,
  SafeImage,
  Skeleton,
  useCharLimit,
} from '@gilnyang/ui';

import * as styles from './page.css';

/** 화면 확인용 이벤트 기록(최근 8개) */
function useEventLog() {
  const [log, setLog] = useState<string[]>([]);
  const push = (line: string) => setLog((prev) => [line, ...prev].slice(0, 8));
  const capture = {
    onCompositionStartCapture: () => push('compositionstart'),
    onCompositionEndCapture: (e: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      push(`compositionend "${e.currentTarget.value}"`),
    // 캡처 단계에서 로그 상태를 바꾸면 onChange 전에 다시 렌더링되어 제어 입력값이 이전 값으로 돌아간다.
    onInput: (e: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      push(
        `input "${e.currentTarget.value}" isComposing=${String((e.nativeEvent as InputEvent).isComposing)}`,
      ),
  };
  return { log, capture };
}

function PlainInputDemo() {
  const [value, setValue] = useState('');
  const limit = useCharLimit<HTMLInputElement>({ max: 5, value, onChange: setValue });
  const { log, capture } = useEventLog();

  return (
    <div className={styles.field}>
      <div className={styles.fieldHeader}>
        <label htmlFor="preview-plain">input · 상한 5 (useState)</label>
        <span>{limit.counterText}</span>
      </div>
      <input id="preview-plain" className={styles.input} {...capture} {...limit.inputProps} />
      <p className={styles.debug}>
        값 &quot;{value}&quot; · countGraphemes {countGraphemes(value)} · .length {value.length}
        {'\n'}
        {log.join('\n')}
      </p>
    </div>
  );
}

interface MemoForm {
  memo: string;
}

function HookFormDemo() {
  const { control, handleSubmit, reset, formState } = useForm<MemoForm>({
    defaultValues: { memo: '' },
  });
  const { field, fieldState } = useController({
    control,
    name: 'memo',
    rules: { validate: (v) => countGraphemes(v.trim()) > 0 || '필수' },
  });
  const limit = useCharLimit<HTMLTextAreaElement>({
    max: 20,
    value: field.value,
    onChange: field.onChange,
    onBlur: field.onBlur,
    ref: field.ref,
  });
  const [submitted, setSubmitted] = useState('');

  return (
    <form
      className={styles.field}
      onSubmit={handleSubmit((data) => {
        setSubmitted(data.memo);
      })}
    >
      <div className={styles.fieldHeader}>
        <label htmlFor="preview-memo">textarea · 상한 20 (react-hook-form useController)</label>
        <span>{limit.counterText}</span>
      </div>
      <textarea
        id="preview-memo"
        name={field.name}
        rows={3}
        className={styles.input}
        {...limit.inputProps}
      />
      <p className={styles.debug}>
        touched(field.onBlur) {String(fieldState.isTouched)} · 오류{' '}
        {fieldState.error?.message ?? '없음'} · 제출 횟수 {formState.submitCount} · 제출 값 &quot;
        {submitted}&quot;
      </p>
      <div className={styles.row}>
        <Button type="submit" size="md">
          제출(비어 있으면 field.ref로 포커스)
        </Button>
        <Button
          type="button"
          size="md"
          variant="secondary"
          onClick={() => reset({ memo: '고양이🐱' })}
        >
          reset(&quot;고양이🐱&quot;)
        </Button>
      </div>
    </form>
  );
}

const logo = '/images/login-logo.png';
// 투명한 모서리에서 로드 후 배경이 사라지는지 확인한다.
const transparentIcon = '/icons/step-active.svg';
// 네트워크나 별도 이미지 파일 없이 실제 디코딩 오류를 발생시킨다.
const brokenImage = 'data:image/png;base64,AA==';

function SafeImageDemo() {
  const [broken, setBroken] = useState(true);
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>SafeImage</h2>
      <div className={styles.samples}>
        <figure className={styles.sample}>
          <SafeImage src={transparentIcon} alt="현재 단계" className={styles.thumbnail} />
          <figcaption>정상</figcaption>
        </figure>
        <figure className={styles.sample}>
          <SafeImage src={brokenImage} alt="고양이 사진" className={styles.thumbnail} />
          <figcaption>불러오기 실패</figcaption>
        </figure>
        <figure className={styles.sample}>
          <SafeImage src={null} alt="프로필 사진" className={styles.avatar} />
          <figcaption>주소 없음</figcaption>
        </figure>
        <figure className={styles.sample}>
          <SafeImage src="" alt="" className={styles.decoration} />
          <figcaption>빈 주소 · 장식용</figcaption>
        </figure>
        <figure className={styles.sample}>
          <SafeImage src={transparentIcon} alt="현재 단계 원형 아이콘" className={styles.avatar} />
          <figcaption>원형</figcaption>
        </figure>
        <figure className={styles.sample}>
          <SafeImage
            src={transparentIcon}
            alt="현재 단계"
            className={styles.thumbnail}
            renderImage={(props) => <Image {...props} fill sizes="80px" unoptimized />}
          />
          <figcaption>next/image · fill</figcaption>
        </figure>
      </div>
      <div className={styles.row}>
        <div className={styles.imageFrame}>
          <SafeImage src={broken ? brokenImage : logo} alt="주소 전환 예시" />
        </div>
        <Button
          type="button"
          size="md"
          variant="secondary"
          onClick={() => setBroken((value) => !value)}
        >
          {broken ? '정상 주소로 변경' : '실패 주소로 변경'}
        </Button>
      </div>
    </section>
  );
}

function SkeletonDemo() {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Skeleton ㊻</h2>
      <div className={styles.list} role="group" aria-label="안부 목록" aria-busy="true">
        <div className={styles.profile}>
          <Skeleton variant="circle" width={48} />
          <div className={styles.field}>
            <Skeleton variant="text" width="min(100%, 250px)" height={26} />
            <Skeleton variant="text" width="min(72%, 180px)" height={26} />
          </div>
        </div>
        <div className={styles.filters}>
          <Skeleton variant="text" width={70} height={20} />
          <Skeleton width={120} height={28} radius="r3_5" />
        </div>
        <div className={styles.cards}>
          <div className={styles.card}>
            <Skeleton />
          </div>
          <div className={styles.card}>
            <Skeleton />
          </div>
        </div>
      </div>
    </section>
  );
}

function ErrorStateDemo() {
  const [retrying, setRetrying] = useState(false);
  const [calls, setCalls] = useState(0);

  return (
    <>
      <ErrorState
        retrying={retrying}
        onRetry={() => {
          setCalls((n) => n + 1);
          setRetrying(true);
          setTimeout(() => setRetrying(false), 1500);
        }}
      />
      <p className={styles.note}>
        onRetry 호출 횟수: {calls} (1.5초 동안 연타해도 1회만 늘어야 함)
      </p>
    </>
  );
}

function ErrorBoundaryTrigger() {
  const [boom, setBoom] = useState(false);
  if (boom) throw new Error('미리보기: 루트 error.tsx 확인용 오류');
  return (
    <Button type="button" size="md" variant="danger" onClick={() => setBoom(true)}>
      렌더링 오류 내기 → app/error.tsx
    </Button>
  );
}

export function StatesPreviewClient() {
  return (
    <main className={styles.page}>
      <section className={styles.section}>
        <h2 className={styles.heading}>useCharLimit</h2>
        <p className={styles.note}>
          확인: 한글 조합 중 안 잘림 → 조합 끝나면 잘림 · 중간 삽입 · 선택 영역 교체 · 붙여넣기(넣은
          부분만 잘림) · 이모지 1자 · 상한에서 입력 차단 · 잘린 뒤 커서가 넣은 부분 끝
        </p>
        <PlainInputDemo />
        <HookFormDemo />
      </section>

      <SafeImageDemo />
      <SkeletonDemo />

      <section className={styles.section}>
        <h2 className={styles.heading}>EmptyState (문구는 예시, 기본 문구 없음)</h2>
        <div className={styles.frame}>
          <EmptyState title="[화면별 제목]" />
        </div>
        <div className={styles.frame}>
          <EmptyState
            title="🐾 [화면별 제목]"
            description="[화면별 설명]"
            action={<Button variant="secondary">[동작]</Button>}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>ErrorState ㊽</h2>
        <div className={styles.frame}>
          <ErrorStateDemo />
        </div>
        <ErrorBoundaryTrigger />
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>NotFoundPage ㉟</h2>
        <div className={styles.frame}>
          <NotFoundPage
            className={styles.notFoundInFrame}
            renderLink={({ href, className, children }) => (
              <Link href={href} className={className}>
                {children}
              </Link>
            )}
          />
        </div>
        <Link href="/ui-preview/states/__missing">없는 주소로 이동 → app/not-found.tsx</Link>
      </section>
    </main>
  );
}
