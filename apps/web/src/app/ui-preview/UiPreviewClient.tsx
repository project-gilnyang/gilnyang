'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: E — 개발 전용 공통 UI 미리보기
// 📍 이 파일: apps/web/src/app/ui-preview/UiPreviewClient.tsx
// 🔨 상태: 로컬 렌더링 및 인터랙션 확인용. API·DB 연결 없음.
// ══════════════════════════════════════════════════════════════
import { useRef, useState } from 'react';

import {
  AppLayout,
  BottomSheet,
  Button,
  Modal,
  Snackbar,
  SnackbarHost,
  TabBar,
  type ButtonVariant,
  type ModalConfirmVariant,
  type TabBarItemId,
  enqueueSnackbar,
} from '@gilnyang/ui';
import { HomeIcon, SparklesIcon, UserIcon } from '@heroicons/react/24/solid';
import { countGraphemes } from '@gilnyang/shared';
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

type BottomSheetScenario =
  'actions' | 'profile' | 'location' | 'memo' | 'async' | 'locked' | 'long';

const bottomSheetScenarios: { id: BottomSheetScenario; label: string }[] = [
  { id: 'actions', label: '액션 선택형' },
  { id: 'profile', label: '프로필 사진 선택형' },
  { id: 'location', label: '위치 권한 안내형' },
  { id: 'memo', label: '돌봄 메모 입력형' },
  { id: 'async', label: '비동기 제출형' },
  { id: 'locked', label: '닫기 제한형' },
  { id: 'long', label: '긴 콘텐츠형' },
];

const appLayoutWidths = [320, 375, 390, 430, 440, 768] as const;
type AppLayoutContent = 'short' | 'long' | 'full-width';

const tabBarPaths: Record<TabBarItemId, string> = {
  home: '/',
  care: '/cats',
  my: '/me',
};

const longSnackbarMessage =
  '요청을 처리하는 동안 연결이 잠시 불안정했어요. 입력한 내용은 그대로 보관했으니 네트워크를 확인한 뒤 다시 시도해 주세요. 문제가 계속되면 잠시 후 다시 이용해 주세요.';
const longUnbrokenSnackbarMessage = '길냥공통Snackbar긴연속문자열가로넘침방지테스트'.repeat(5);

export function UiPreviewClient() {
  const [clickCount, setClickCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalScenario | null>(null);
  const [confirmCount, setConfirmCount] = useState(0);
  const [submitStatus, setSubmitStatus] = useState('아직 확인 동작이 실행되지 않았습니다.');
  const [inputValue, setInputValue] = useState('');
  const focusRef = useRef<HTMLButtonElement>(null);
  const [activeBottomSheet, setActiveBottomSheet] = useState<BottomSheetScenario | null>(null);
  const [memo, setMemo] = useState('');
  const [sheetLoading, setSheetLoading] = useState(false);
  const sheetSubmittingRef = useRef(false);
  const [sheetSubmitCount, setSheetSubmitCount] = useState(0);
  const [sheetStatus, setSheetStatus] = useState('아직 시트 동작이 실행되지 않았습니다.');
  const [appLayoutWidth, setAppLayoutWidth] = useState<(typeof appLayoutWidths)[number]>(375);
  const [appLayoutContent, setAppLayoutContent] = useState<AppLayoutContent>('short');
  const [tabBarWidth, setTabBarWidth] = useState<(typeof appLayoutWidths)[number]>(440);
  const [activeTabItem, setActiveTabItem] = useState<TabBarItemId>('home');
  const [hasUnreadTabNotification, setHasUnreadTabNotification] = useState(true);
  const [snackbarWidth, setSnackbarWidth] = useState<(typeof appLayoutWidths)[number]>(440);
  const [snackbarHasTabBar, setSnackbarHasTabBar] = useState(true);
  const [snackbarPlacement, setSnackbarPlacement] = useState<'sample' | 'viewport'>('sample');
  const [showStaticSnackbar, setShowStaticSnackbar] = useState(false);
  const [snackbarEnqueueCount, setSnackbarEnqueueCount] = useState(0);
  const [snackbarStatus, setSnackbarStatus] = useState(
    '아직 enqueueSnackbar을 호출하지 않았습니다.',
  );

  const enqueuePreviewSnackbar = (message: string) => {
    setShowStaticSnackbar(false);
    enqueueSnackbar(message);
    setSnackbarEnqueueCount((count) => count + 1);
    setSnackbarStatus(`마지막 호출 문구: ${message || '(빈 문자열)'}`);
  };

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

  const handleSheetSave = async () => {
    if (sheetSubmittingRef.current) return;

    sheetSubmittingRef.current = true;
    setSheetLoading(true);
    setSheetSubmitCount((count) => count + 1);
    setSheetStatus('저장 요청 중…');

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 2000));
      setSheetStatus('저장 성공: 부모 상태를 변경해 시트를 닫았습니다.');
      setActiveBottomSheet(null);
    } finally {
      sheetSubmittingRef.current = false;
      setSheetLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <header>
        <h1>공통 UI 미리보기</h1>
        <p>개발 환경 전용 페이지입니다. API 또는 DB를 호출하지 않습니다.</p>
      </header>

      <section className={styles.section} aria-labelledby="app-layout-title">
        <h2 id="app-layout-title">공통 AppLayout 미리보기</h2>
        <p>
          한 번에 하나의 부모 너비와 콘텐츠만 렌더링합니다. 768px 부모에서도 AppLayout은 최대
          440px로 가운데 배치됩니다. 프레임 자체의 최소 높이 100dvh를 그대로 확인합니다.
        </p>
        <div className={styles.controls} aria-label="부모 컨테이너 너비 선택">
          {appLayoutWidths.map((width) => (
            <Button
              key={width}
              size="md"
              variant={appLayoutWidth === width ? 'primary' : 'secondary'}
              aria-pressed={appLayoutWidth === width}
              onClick={() => setAppLayoutWidth(width)}
            >
              {width}px
            </Button>
          ))}
        </div>
        <div className={styles.controls} aria-label="AppLayout 콘텐츠 선택">
          {(
            [
              ['short', '짧은 콘텐츠'],
              ['long', '긴 콘텐츠'],
              ['full-width', '전체 너비 콘텐츠'],
            ] as const
          ).map(([content, label]) => (
            <Button
              key={content}
              size="md"
              variant={appLayoutContent === content ? 'primary' : 'secondary'}
              aria-pressed={appLayoutContent === content}
              onClick={() => setAppLayoutContent(content)}
            >
              {label}
            </Button>
          ))}
        </div>
        <output className={styles.status} aria-live="polite">
          부모 너비: {appLayoutWidth}px · 선택 콘텐츠: {appLayoutContent} · 실제 AppLayout 최대
          너비: 440px
        </output>
        <div
          className={styles.appLayoutViewport}
          style={{ width: `${appLayoutWidth}px` }}
          role="group"
          aria-label={`${appLayoutWidth}px 부모 컨테이너`}
        >
          <AppLayout className={styles.appLayoutCustom}>
            {appLayoutContent === 'short' && (
              <div className={styles.appLayoutContent}>
                <h3>짧은 콘텐츠</h3>
                <p>AppLayout이 화면 높이보다 짧은 내용에서도 최소 100dvh를 유지합니다.</p>
                <div className={styles.appLayoutFullWidth}>좌우 여백 없는 전체 너비 영역</div>
              </div>
            )}
            {appLayoutContent === 'long' && (
              <div className={styles.appLayoutContent}>
                <h3>긴 콘텐츠</h3>
                {Array.from({ length: 18 }, (_, index) => (
                  <p key={index}>
                    긴 본문 {index + 1}: 고정 높이나 overflow 제한 없이 문서 스크롤로 콘텐츠를
                    확인합니다.
                  </p>
                ))}
              </div>
            )}
            {appLayoutContent === 'full-width' && (
              <div className={styles.appLayoutFullWidth}>
                이미지·지도처럼 AppLayout의 좌우 padding 없이 부모 너비를 사용하는 영역입니다.
              </div>
            )}
            <div className={styles.appLayoutContent}>
              <h3>본문 흐름 버튼</h3>
              <p>일반 하단 액션은 고정하지 않고 본문 콘텐츠 뒤에 배치합니다.</p>
              <Button fullWidth>본문 끝의 일반 버튼</Button>
              <div className={styles.controls}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSubmitStatus('AppLayout 내부에서 연 안내형 Modal입니다.');
                    setActiveModal('info');
                  }}
                >
                  Modal 호환 확인
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSheetStatus('AppLayout 내부에서 연 액션형 BottomSheet입니다.');
                    setActiveBottomSheet('actions');
                  }}
                >
                  BottomSheet 호환 확인
                </Button>
              </div>
            </div>
          </AppLayout>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="tab-bar-title">
        <h2 id="tab-bar-title">공통 TabBar 미리보기</h2>
        <p>
          선택한 너비의 AppLayout 안에서 로컬 이동 상태만 바꿉니다. 가상 경로는 홈 /, 안부·돌봄
          /cats, MY /me이며 실제 페이지 이동이나 라우팅 변경은 없습니다.
        </p>
        <p className={styles.modalNote}>
          440px 프레임에서 좌우 16px · TabBar 최대 너비 408px · 높이 64px · 하단 12px입니다.
          아이콘은 Heroicons 24/solid의 HomeIcon, SparklesIcon, UserIcon을 사용합니다. Figma 원본은
          비활성 상태도 채워진 실루엣이며, 아이콘 선·면 형상은 원본 벡터와 완전히 같지는 않을 수
          있습니다.
        </p>
        <p className={styles.modalNote}>
          TabBar 뒤의 카드로 반투명 효과를 확인할 수 있습니다. Modal과 BottomSheet는 Portal로
          브라우저 viewport 기준 표시되므로 이 가상 부모 너비와 구분해 확인하세요.
        </p>
        <div className={styles.controls} role="group" aria-label="TabBar 부모 화면 너비 선택">
          {appLayoutWidths.map((width) => (
            <Button
              key={width}
              size="md"
              variant={tabBarWidth === width ? 'primary' : 'secondary'}
              aria-pressed={tabBarWidth === width}
              onClick={() => setTabBarWidth(width)}
            >
              {width}px
            </Button>
          ))}
        </div>
        <output className={styles.status} aria-live="polite">
          부모 너비 {tabBarWidth}px · AppLayout 실제 너비 최대 440px · 활성 메뉴 {activeTabItem} ·
          가상 경로 {tabBarPaths[activeTabItem]}
        </output>
        <div
          className={styles.tabBarPreviewViewport}
          style={{ width: `${tabBarWidth}px` }}
          role="group"
          aria-label={`${tabBarWidth}px 너비의 TabBar AppLayout 미리보기`}
        >
          <AppLayout className={styles.tabBarAppFrame}>
            <div className={styles.tabBarContent}>
              <h3>유리 배경 확인</h3>
              <p>
                아래 카드가 TabBar 뒤에 이어져 반투명 배경, 테두리와 그림자를 확인할 수 있습니다.
              </p>
              <div className={styles.tabBarBackgroundCard}>
                <strong>카드 콘텐츠</strong>
                <span>TabBar 뒤 배경 샘플</span>
                <span>320px부터 768px 부모까지 반응형으로 확인합니다.</span>
              </div>
              <div className={styles.controls}>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSubmitStatus('TabBar가 포함된 AppLayout에서 연 Modal입니다.');
                    setActiveModal('info');
                  }}
                >
                  Modal 열기
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSheetStatus('TabBar가 포함된 AppLayout에서 연 BottomSheet입니다.');
                    setActiveBottomSheet('actions');
                  }}
                >
                  BottomSheet 열기
                </Button>
              </div>
            </div>
            <div className={styles.tabBarDock}>
              <TabBar
                activeItem={activeTabItem}
                items={{
                  home: { href: tabBarPaths.home, icon: <HomeIcon /> },
                  care: { href: tabBarPaths.care, icon: <SparklesIcon /> },
                  my: { href: tabBarPaths.my, icon: <UserIcon /> },
                }}
                hasUnreadNotification={hasUnreadTabNotification}
                renderLink={(props) => (
                  <a
                    {...props}
                    onClick={(event) => {
                      event.preventDefault();
                      const nextItem = (Object.keys(tabBarPaths) as TabBarItemId[]).find(
                        (id) => tabBarPaths[id] === props.href,
                      );
                      if (nextItem) setActiveTabItem(nextItem);
                    }}
                  />
                )}
              />
            </div>
          </AppLayout>
        </div>
        <div className={styles.controls}>
          <Button
            variant="secondary"
            aria-pressed={hasUnreadTabNotification}
            onClick={() => setHasUnreadTabNotification((value) => !value)}
          >
            MY 미확인 알림 {hasUnreadTabNotification ? '끄기' : '켜기'}
          </Button>
        </div>
      </section>

      <section
        className={`${styles.section} ${styles.snackbarSection}`}
        aria-labelledby="snackbar-title"
      >
        <h2 id="snackbar-title">공통 Snackbar 미리보기</h2>
        <p>
          실제 <code>Snackbar</code>, <code>SnackbarHost</code>, <code>enqueueSnackbar</code>를
          사용합니다. Host는 이 섹션에 하나만 마운트하며 대기열이나 타이머를 별도로 만들지 않습니다.
        </p>
        <p className={styles.modalNote}>
          표본 배치는 선택한 AppLayout 폭 안에서 확인합니다. 브라우저 viewport 배치는 화면 전체를
          기준으로 고정됩니다. 768px 선택 시 AppLayout은 440px로 제한됩니다.
        </p>

        <div className={styles.controls} role="group" aria-label="Snackbar 부모 화면 너비 선택">
          {appLayoutWidths.map((width) => (
            <Button
              key={width}
              size="md"
              variant={snackbarWidth === width ? 'primary' : 'secondary'}
              aria-pressed={snackbarWidth === width}
              onClick={() => setSnackbarWidth(width)}
            >
              {width}px
            </Button>
          ))}
        </div>

        <div className={styles.controls} role="group" aria-label="Snackbar 배치 방식 선택">
          <Button
            size="md"
            variant={snackbarPlacement === 'sample' ? 'primary' : 'secondary'}
            aria-pressed={snackbarPlacement === 'sample'}
            onClick={() => setSnackbarPlacement('sample')}
          >
            표본 내부 배치
          </Button>
          <Button
            size="md"
            variant={snackbarPlacement === 'viewport' ? 'primary' : 'secondary'}
            aria-pressed={snackbarPlacement === 'viewport'}
            onClick={() => setSnackbarPlacement('viewport')}
          >
            실제 viewport 배치
          </Button>
          <Button
            size="md"
            variant={snackbarHasTabBar ? 'primary' : 'secondary'}
            aria-pressed={snackbarHasTabBar}
            onClick={() => setSnackbarHasTabBar((value) => !value)}
          >
            TabBar {snackbarHasTabBar ? '있음' : '없음'}
          </Button>
        </div>

        <output className={styles.status} aria-live="polite">
          선택 너비 {snackbarWidth}px · AppLayout 최대 440px · 배치{' '}
          {snackbarPlacement === 'sample' ? '표본 내부' : '브라우저 viewport'} · TabBar{' '}
          {snackbarHasTabBar ? '있음: 하단 92px + safe area' : '없음: 하단 16px + safe area'}
        </output>

        <div className={styles.controls}>
          <Button
            variant="secondary"
            aria-pressed={showStaticSnackbar}
            onClick={() => setShowStaticSnackbar((value) => !value)}
          >
            정적 Snackbar {showStaticSnackbar ? '숨기기' : '스타일 보기'}
          </Button>
        </div>
        {showStaticSnackbar && (
          <div className={styles.snackbarStaticSample}>
            <p>정적 시각 표본 · 대기열에는 추가되지 않습니다.</p>
            <Snackbar message="클립보드에 복사했어요." />
          </div>
        )}

        <div className={styles.controls} role="group" aria-label="Snackbar 메시지 시나리오">
          <Button onClick={() => enqueuePreviewSnackbar('클립보드에 복사했어요.')}>
            일반 안내
          </Button>
          <Button onClick={() => enqueuePreviewSnackbar('저장했어요.')}>성공</Button>
          <Button onClick={() => enqueuePreviewSnackbar('다시 시도해 주세요.')}>실패</Button>
          <Button onClick={() => enqueuePreviewSnackbar('밥자리를 삭제했어요.')}>삭제 완료</Button>
          <Button onClick={() => enqueuePreviewSnackbar(longSnackbarMessage)}>긴 메시지</Button>
          <Button onClick={() => enqueuePreviewSnackbar(longUnbrokenSnackbarMessage)}>
            긴 연속 문자열
          </Button>
          <Button
            onClick={() => {
              ['첫 번째 메시지입니다.', '두 번째 메시지입니다.', '세 번째 메시지입니다.'].forEach(
                enqueuePreviewSnackbar,
              );
            }}
          >
            서로 다른 메시지 3개 연속 호출
          </Button>
          <Button
            onClick={() => {
              ['같은 메시지입니다.', '같은 메시지입니다.', '같은 메시지입니다.'].forEach(
                enqueuePreviewSnackbar,
              );
            }}
          >
            같은 메시지 3회 호출
          </Button>
          <Button variant="secondary" onClick={() => enqueuePreviewSnackbar('   ')}>
            공백 메시지 무시 확인
          </Button>
          <Button
            variant="secondary"
            onClick={() => enqueuePreviewSnackbar('타이머 시작 후 다음 메시지를 추가해 보세요.')}
          >
            타이머 유지 확인 시작
          </Button>
          <Button
            variant="secondary"
            onClick={() => enqueuePreviewSnackbar('기존 메시지 표시 중 추가된 대기 메시지입니다.')}
          >
            표시 중 다음 메시지 추가
          </Button>
        </div>

        <output className={`${styles.status} ${styles.snackbarStatus}`} aria-live="polite">
          enqueueSnackbar 호출: {snackbarEnqueueCount}회 · {snackbarStatus}
        </output>
        <p className={styles.modalNote}>
          검증 기준: 한 번에 하나씩 FIFO 표시 · 기본 3초 후 퇴장 모션 160ms · 표시 중 추가 호출은
          현재 타이머를 유지 · 공백만 있는 문구는 무시 · pointer-events 없음.
        </p>

        <div className={styles.controls} role="group" aria-label="Snackbar 오버레이 레이어 확인">
          <Button
            variant="secondary"
            onClick={() => {
              enqueuePreviewSnackbar('Modal 위 Snackbar 레이어를 확인합니다.');
              setSubmitStatus('Snackbar Host z-index 1100과 Modal 1000/1001을 비교합니다.');
              setActiveModal('info');
            }}
          >
            Snackbar + Modal 레이어
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              enqueuePreviewSnackbar('BottomSheet 위 Snackbar 레이어를 확인합니다.');
              setSheetStatus('Snackbar Host z-index 1100과 BottomSheet 1000/1001을 비교합니다.');
              setActiveBottomSheet('actions');
            }}
          >
            Snackbar + BottomSheet 레이어
          </Button>
        </div>

        <div
          className={styles.snackbarPreviewViewport}
          style={{ width: `${snackbarWidth}px` }}
          role="group"
          aria-label={`${snackbarWidth}px Snackbar 표본 컨테이너`}
        >
          <AppLayout className={styles.snackbarPreviewAppLayout}>
            <div className={styles.snackbarCanvas}>
              <div className={styles.snackbarCanvasContent}>
                <h3>배치 및 반응형 표본</h3>
                <p>
                  Snackbar와 선택적 TabBar가 이 표본 안에 배치됩니다. 좁은 화면에서 좌우 넘침이
                  없는지 확인하세요.
                </p>
              </div>

              {snackbarHasTabBar && (
                <div
                  className={
                    snackbarPlacement === 'sample'
                      ? styles.snackbarTabBarSampleDock
                      : styles.snackbarTabBarViewportDock
                  }
                >
                  <TabBar
                    activeItem={activeTabItem}
                    items={{
                      home: { href: tabBarPaths.home, icon: <HomeIcon /> },
                      care: { href: tabBarPaths.care, icon: <SparklesIcon /> },
                      my: { href: tabBarPaths.my, icon: <UserIcon /> },
                    }}
                    hasUnreadNotification={hasUnreadTabNotification}
                    renderLink={(props) => (
                      <a
                        {...props}
                        onClick={(event) => {
                          event.preventDefault();
                          const nextItem = (Object.keys(tabBarPaths) as TabBarItemId[]).find(
                            (id) => tabBarPaths[id] === props.href,
                          );
                          if (nextItem) setActiveTabItem(nextItem);
                        }}
                      />
                    )}
                  />
                </div>
              )}

              <SnackbarHost
                className={
                  snackbarPlacement === 'sample'
                    ? snackbarHasTabBar
                      ? styles.snackbarHostSampleWithTabBar
                      : styles.snackbarHostSample
                    : snackbarHasTabBar
                      ? styles.snackbarHostViewportWithTabBar
                      : styles.snackbarHostViewport
                }
              />
            </div>
          </AppLayout>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="button-preview-title">
        <h2 id="button-preview-title">공통 Button 미리보기</h2>
        <div className={styles.buttonGroup} role="group" aria-labelledby="variants-title">
          <h3 id="variants-title">Variant · web</h3>
          <div className={styles.row}>
            {variants.map((variant) => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </div>
        </div>

        <div className={styles.buttonGroup} role="group" aria-labelledby="sizes-title">
          <h3 id="sizes-title">크기 및 appearance</h3>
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
        </div>

        <div className={styles.buttonGroup} role="group" aria-labelledby="states-title">
          <h3 id="states-title">disabled · loading</h3>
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
        </div>

        <div className={styles.buttonGroup} role="group" aria-labelledby="layout-title">
          <h3 id="layout-title">부모 flex 배치 · className</h3>
          <div className={styles.modalActions}>
            <Button variant="secondary" fullWidth>
              취소
            </Button>
            <Button fullWidth>진행하기</Button>
          </div>
          <div className={styles.row}>
            <Button className={styles.customClass}>외부 className</Button>
          </div>
        </div>

        <div className={styles.buttonGroup} role="group" aria-labelledby="keyboard-title">
          <h3 id="keyboard-title">ref 및 키보드</h3>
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
        </div>

        <div className={styles.buttonGroup} role="group" aria-labelledby="motion-title">
          <h3 id="motion-title">Hover · active · reduced motion</h3>
          <p>
            버튼 위에 포인터를 올리거나 누른 상태를 확인하세요. OS의 동작 줄이기 설정으로 스피너도
            확인합니다.
          </p>
          <Button loading loadingText="동작 줄이기 설정 확인">
            확인
          </Button>
        </div>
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

      <section className={styles.section} aria-labelledby="bottom-sheet-title">
        <h2 id="bottom-sheet-title">공통 BottomSheet 미리보기</h2>
        <p>
          각 시나리오는 독립적으로 열립니다. 로컬 상태만 사용하며 업로드, API, DB, 지도와 위치
          권한은 연결하지 않습니다.
        </p>
        <p className={styles.modalNote}>
          확인 기준: 최대 너비 440px · 상단 radius 24px · 좌우 여백 16px · handle 40×4px · 제목
          18/25px · 본문 15/22px · 긴 본문 내부 스크롤 · footer 고정 영역.
        </p>
        <div className={styles.row}>
          {bottomSheetScenarios.map(({ id, label }) => (
            <Button
              key={id}
              variant="secondary"
              onClick={() => {
                setSheetStatus('아직 시트 동작이 실행되지 않았습니다.');
                setActiveBottomSheet(id);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        <output className={styles.status} aria-live="polite">
          저장 제출: {sheetSubmitCount}회 · {sheetLoading ? '제출 중' : '대기'} · {sheetStatus}
        </output>
        <Button variant="secondary" onClick={() => setSheetSubmitCount(0)}>
          제출 횟수 초기화
        </Button>

        {activeBottomSheet && (
          <BottomSheet
            open
            onOpenChange={(open) => {
              if (!open) setActiveBottomSheet(null);
            }}
            title={
              activeBottomSheet === 'actions'
                ? '고양이 더보기'
                : activeBottomSheet === 'profile'
                  ? '프로필 사진'
                  : activeBottomSheet === 'location'
                    ? '위치 권한을 허용해 주세요'
                    : activeBottomSheet === 'memo'
                      ? '오늘의 돌봄 메모'
                      : activeBottomSheet === 'async'
                        ? '저장 요청 테스트'
                        : activeBottomSheet === 'locked'
                          ? '닫기 제한 테스트'
                          : '긴 콘텐츠와 포커스 테두리 확인'
            }
            description={
              activeBottomSheet === 'location'
                ? '현재 위치를 확인하려면 브라우저에서 위치 권한을 허용해 주세요.'
                : activeBottomSheet === 'long'
                  ? '본문만 스크롤되고 상단 핸들과 하단 버튼은 유지되는지, 입력 포커스 테두리가 잘리지 않는지 확인합니다.'
                  : undefined
            }
            hideTitle={activeBottomSheet === 'actions'}
            loading={activeBottomSheet === 'async' && sheetLoading}
            dismissible={activeBottomSheet !== 'locked'}
            footer={
              activeBottomSheet === 'profile' ? (
                <Button fullWidth variant="secondary" onClick={() => setActiveBottomSheet(null)}>
                  취소
                </Button>
              ) : activeBottomSheet === 'location' ? (
                <Button fullWidth onClick={() => setActiveBottomSheet(null)}>
                  확인
                </Button>
              ) : activeBottomSheet === 'memo' ? (
                <Button
                  fullWidth
                  disabled={countGraphemes(memo) === 0}
                  onClick={() => {
                    setSheetStatus('메모 저장 테스트 완료: 로컬 상태만 사용했습니다.');
                    setActiveBottomSheet(null);
                  }}
                >
                  저장
                </Button>
              ) : activeBottomSheet === 'async' ? (
                <Button
                  fullWidth
                  loading={sheetLoading}
                  loadingText="저장 중…"
                  onClick={handleSheetSave}
                >
                  2초 저장 모의 실행
                </Button>
              ) : activeBottomSheet === 'locked' ? (
                <Button fullWidth onClick={() => setActiveBottomSheet(null)}>
                  테스트 종료: 부모 상태로 닫기
                </Button>
              ) : activeBottomSheet === 'long' ? (
                <Button fullWidth onClick={() => setActiveBottomSheet(null)}>
                  닫기
                </Button>
              ) : null
            }
          >
            {activeBottomSheet === 'actions' && (
              <div className={styles.sheetActionList}>
                <button
                  className={styles.sheetAction}
                  onClick={() => {
                    setSheetStatus('수정하기를 선택했습니다.');
                    setActiveBottomSheet(null);
                  }}
                >
                  수정하기
                </button>
                <button
                  className={`${styles.sheetAction} ${styles.sheetActionDanger}`}
                  onClick={() => {
                    setSheetStatus('삭제하기를 선택했습니다. 실제 삭제는 수행하지 않았습니다.');
                    setActiveBottomSheet(null);
                  }}
                >
                  삭제하기
                </button>
              </div>
            )}

            {activeBottomSheet === 'profile' && (
              <div className={styles.sheetActionList}>
                <button
                  className={styles.sheetAction}
                  onClick={() => {
                    setSheetStatus('사진 선택하기를 선택했습니다. 업로드는 하지 않았습니다.');
                    setActiveBottomSheet(null);
                  }}
                >
                  사진 선택하기
                </button>
                <button
                  className={styles.sheetAction}
                  onClick={() => {
                    setSheetStatus(
                      '기본 이미지로 바꾸기를 선택했습니다. 이미지는 변경하지 않았습니다.',
                    );
                    setActiveBottomSheet(null);
                  }}
                >
                  기본 이미지로 바꾸기
                </button>
              </div>
            )}

            {activeBottomSheet === 'location' && (
              <p className={styles.sheetBodyText}>
                위치를 허용하지 않아도 지도를 움직여 직접 찾을 수 있어요. 이 미리보기는 브라우저
                권한을 요청하지 않습니다.
              </p>
            )}

            {activeBottomSheet === 'memo' && (
              <label className={styles.sheetForm}>
                돌봄 메모
                <textarea
                  className={styles.sheetTextarea}
                  value={memo}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    if (countGraphemes(nextValue) <= 200) setMemo(nextValue);
                  }}
                  placeholder="오늘의 돌봄 내용을 적어 주세요."
                  rows={5}
                />
                <span className={styles.sheetCharacterCount}>{countGraphemes(memo)} / 200자</span>
              </label>
            )}

            {activeBottomSheet === 'async' && (
              <div className={styles.sheetBodyText}>
                <p>제출 중에는 드래그, Escape, 딤 클릭 닫기가 막힙니다.</p>
                <p>버튼 연속 클릭은 ref와 loading 상태로 한 번만 처리합니다.</p>
                <p aria-live="polite">
                  제출 횟수 {sheetSubmitCount}회 · {sheetLoading ? '2초 지연 중…' : sheetStatus}
                </p>
              </div>
            )}

            {activeBottomSheet === 'locked' && (
              <p className={styles.sheetBodyText}>
                dismissible=false 상태입니다. 딤 클릭, Escape, 아래 드래그로 닫히지 않아야 하며
                footer의 테스트 종료 버튼은 부모 상태를 직접 변경합니다.
              </p>
            )}

            {activeBottomSheet === 'long' && (
              <div className={styles.sheetLongContent}>
                {Array.from({ length: 12 }, (_, index) => (
                  <p key={index}>
                    긴 콘텐츠 {index + 1}: 본문 영역만 스크롤되는지 확인합니다. 핸들과 footer 버튼이
                    화면에 유지되고, 아래 입력 요소를 키보드로 포커스했을 때 outline이 잘리지 않아야
                    합니다.
                  </p>
                ))}
                <label className={styles.sheetForm}>
                  스크롤 영역 안 입력 포커스 확인
                  <input className={styles.sheetInput} placeholder="Tab 키로 포커스하세요" />
                </label>
              </div>
            )}
          </BottomSheet>
        )}
      </section>
    </main>
  );
}
