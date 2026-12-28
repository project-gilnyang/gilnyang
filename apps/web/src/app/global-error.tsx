// 담당: E — 루트 레이아웃 실패 시에도 전역 스타일과 Provider 없이 동작한다.
'use client';

import { useTransition } from 'react';

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const [retrying, startTransition] = useTransition();

  return (
    <html lang="ko">
      <head>
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <body
        style={{
          margin: 0,
          fontFamily: 'system-ui, sans-serif',
          background: '#FFFFFF',
          color: '#1A1C20',
        }}
      >
        <main
          role="alert"
          style={{
            minHeight: '100dvh',
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
          }}
        >
          <p>😿 불러오지 못했어요</p>
          <button
            type="button"
            disabled={retrying}
            aria-busy={retrying}
            style={{ minHeight: 44, font: 'inherit' }}
            onClick={() => startTransition(retry)}
          >
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}
