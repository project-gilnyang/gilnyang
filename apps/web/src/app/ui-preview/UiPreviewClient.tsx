'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 Button 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/UiPreviewClient.tsx
// 🔨 상태: 로컬 렌더링 및 인터랙션 확인용. API·DB 연결 없음.
// ══════════════════════════════════════════════════════════════
import { useRef, useState } from 'react';

import { Button, Modal, type ButtonVariant, type ModalConfirmVariant } from '@gilnyang/ui';
import '@gilnyang/theme';

import * as styles from './page.css';

const variants: ButtonVariant[] = [
  'primary',
  'secondary',
  'neutral',
  'danger',
  'positive',
  'dangerSubtle',
];

type ModalScenario =
  | 'info'
  | 'confirm'
  | 'progress'
  | 'danger'
  | 'input'
  | 'async-success'
  | 'async-failure'
  | 'disabled'
  | 'long';

const modalScenarios: { id: ModalScenario; label: string }[] = [
  { id: 'info', label: '안내형' },
  { id: 'confirm', label: '일반 확인형' },
  { id: 'progress', label: '진행형' },
  { id: 'danger', label: '위험형' },
  { id: 'input', label: '입력형' },
  { id: 'async-success', label: '비동기 성공형' },
  { id: 'async-failure', label: '비동기 실패형' },
  { id: 'disabled', label: '확인 비활성' },
  { id: 'long', label: '긴 콘텐츠' },
];

const modalVariants: Record<ModalScenario, ModalConfirmVariant> = {
  info: 'neutral',
  confirm: 'neutral',
  progress: 'primary',
  danger: 'danger',
  input: 'primary',
  'async-success': 'primary',
  'async-failure': 'primary',
  disabled: 'neutral',
  long: 'neutral',
};

export function UiPreviewClient() {
  const [clickCount, setClickCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalScenario | null>(null);
  const [confirmCount, setConfirmCount] = useState(0);
  const [submitStatus, setSubmitStatus] = useState('아직 확인 동작이 실행되지 않았습니다.');
  const [inputValue, setInputValue] = useState('');
  const focusRef = useRef<HTMLButtonElement>(null);

  const handleModalConfirm = async () => {
    setConfirmCount((count) => count + 1);
    setSubmitStatus('확인 동작 실행 중…');

    if (activeModal === 'async-success' || activeModal === 'async-failure') {
      await new Promise((resolve) => window.setTimeout(resolve, 2000));

      if (activeModal === 'async-failure') {
        throw new Error('미리보기에서 만든 예시 실패입니다.');
      }
    }

    setSubmitStatus(
      activeModal === 'async-success'
        ? '비동기 성공: 모달을 닫았습니다.'
        : '확인 완료: 모달을 닫았습니다.',
    );
    setActiveModal(null);
  };

  return (
    <main className={styles.page}>
      <header>
        <h1>공통 Button 미리보기</h1>
        <p>개발 환경 전용 페이지입니다. API 또는 DB를 호출하지 않습니다.</p>
      </header>

      <section className={styles.section} aria-labelledby="variants-title">
        <h2 id="variants-title">Variant · web</h2>
        <div className={styles.row}>
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sizes-title">
        <h2 id="sizes-title">크기 및 appearance</h2>
        <div className={styles.row}>
          <Button size="md">web md · 44px</Button>
          <Button size="lg">web lg · 52px</Button>
          <Button appearance="admin" size="md">
            admin md · 44px
          </Button>
          <Button appearance="admin" size="lg">
            admin lg · 52px
          </Button>
          <Button fullWidth>fullWidth</Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="states-title">
        <h2 id="states-title">disabled · loading</h2>
        <div className={styles.row}>
          <Button disabled>disabled</Button>
          <Button loading>children 유지</Button>
          <Button loading loadingText="저장 중…">
            저장하기
          </Button>
          <Button
            loading={loading}
            loadingText="처리 중…"
            onClick={() => setClickCount((n) => n + 1)}
          >
            중복 클릭 방지 확인
          </Button>
        </div>
        <div className={styles.controls}>
          <Button variant="secondary" onClick={() => setLoading((value) => !value)}>
            {loading ? 'Loading 끄기' : 'Loading 켜기'}
          </Button>
          <Button variant="secondary" onClick={() => setClickCount(0)}>
            횟수 초기화
          </Button>
          <output className={styles.status} aria-live="polite">
            클릭 횟수: {clickCount} · loading 버튼은 disabled 상태라 클릭되지 않아야 합니다.
          </output>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="layout-title">
        <h2 id="layout-title">부모 flex 배치 · className</h2>
        <div className={styles.modalActions}>
          <Button variant="secondary" fullWidth>
            취소
          </Button>
          <Button fullWidth>진행하기</Button>
        </div>
        <div className={styles.row}>
          <Button className={styles.customClass}>외부 className</Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="keyboard-title">
        <h2 id="keyboard-title">ref 및 키보드</h2>
        <div className={styles.row}>
          <Button ref={focusRef}>ref 대상 버튼</Button>
          <Button variant="secondary" onClick={() => focusRef.current?.focus()}>
            ref 버튼에 focus
          </Button>
        </div>
        <p>
          Tab으로 버튼을 이동하고 Enter 또는 Space로 활성화하세요. 포커스 링은 Tab 이동 시
          확인합니다.
        </p>
      </section>

      <section className={styles.section} aria-labelledby="motion-title">
        <h2 id="motion-title">Hover · active · reduced motion</h2>
        <p>
          버튼 위에 포인터를 올리거나 누른 상태를 확인하세요. OS의 동작 줄이기 설정으로 스피너도
          확인합니다.
        </p>
        <Button loading loadingText="동작 줄이기 설정 확인">
          확인
        </Button>
      </section>

      <section className={styles.section} aria-labelledby="modal-title">
        <h2 id="modal-title">공통 Modal 미리보기</h2>
        <p>
          로컬 상태만 사용합니다. 비동기 성공·실패는 2초 지연으로 흉내 내며 API나 DB에는 연결하지
          않습니다.
        </p>
        <p className={styles.modalNote}>
          확인 기준: 최대 너비 382px · 안쪽 여백 24px · radius 20px · 제목 18/25px · 설명 15/22px ·
          버튼 높이 52px, 글자 16px, radius 12px · 버튼 영역 334px (2개일 때 161px씩, 간격 12px).
        </p>
        <div className={styles.row}>
          {modalScenarios.map(({ id, label }) => (
            <Button
              key={id}
              variant="secondary"
              onClick={() => {
                setSubmitStatus('아직 확인 동작이 실행되지 않았습니다.');
                setActiveModal(id);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <output className={styles.status} aria-live="polite">
          확인 콜백 호출: {confirmCount}회 · {submitStatus}
        </output>
        <Button variant="secondary" onClick={() => setConfirmCount(0)}>
          확인 횟수 초기화
        </Button>

        {activeModal && (
          <Modal
            open
            onOpenChange={(open) => {
              if (!open) setActiveModal(null);
            }}
            title={
              activeModal === 'long'
                ? '긴 제목의 모달 레이아웃과 포커스, 버튼 배치를 확인합니다'
                : `${modalScenarios.find(({ id }) => id === activeModal)?.label} Modal`
            }
            description={
              activeModal === 'long'
                ? '화면이 짧거나 콘텐츠가 길어도 제목과 설명, 본문, 버튼 영역이 잘리지 않고 본문만 스크롤되는지 확인합니다. 작은 화면에서는 좌우 여백과 모달 너비가 유동적으로 줄어듭니다.'
                : '정책에 맞춘 공통 모달 디자인과 확인 동작을 테스트합니다.'
            }
            cancelText={activeModal === 'info' ? undefined : '취소'}
            confirmVariant={modalVariants[activeModal]}
            confirmText={activeModal === 'danger' ? '삭제하기' : '확인'}
            confirmDisabled={activeModal === 'disabled'}
            loadingText="처리 중…"
            onConfirm={handleModalConfirm}
            onError={(error) => {
              setSubmitStatus(
                `실패 후 모달 유지: ${error instanceof Error ? error.message : String(error)}`,
              );
            }}
          >
            {activeModal === 'input' && (
              <label className={styles.modalInputLabel}>
                초대 코드 이름
                <input
                  className={styles.modalInput}
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  placeholder="이름을 입력하세요"
                />
              </label>
            )}
            {activeModal === 'long' && (
              <div className={styles.longContent}>
                {Array.from({ length: 12 }, (_, index) => (
                  <p key={index} className={styles.longParagraph}>
                    긴 콘텐츠 {index + 1}: 모달 본문을 스크롤해도 확인 버튼은 아래에 유지되고,
                    제목과 설명 및 입력 내용이 가려지지 않는지 확인합니다.
                  </p>
                ))}
              </div>
            )}
            <p className={styles.modalNote} aria-live="polite">
              확인 콜백 {confirmCount}회 · {submitStatus}
              {activeModal === 'async-success' || activeModal === 'async-failure'
                ? ' · 제출 중 취소·Escape·외부 클릭 및 중복 확인이 차단됩니다.'
                : ''}
            </p>
          </Modal>
        )}
      </section>
    </main>
  );
}
