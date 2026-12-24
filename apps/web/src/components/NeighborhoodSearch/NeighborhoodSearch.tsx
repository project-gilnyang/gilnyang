// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 동네 검색 공용 부품
// 📍 이 파일: apps/web/src/components/NeighborhoodSearch/NeighborhoodSearch.tsx
// 🔗 협력 및 연결 — D 승급 화면과 C 마이페이지 동네 화면이 사용. useGetNeighborhoodsSearch, RegionPreview.
// 📚 근거 — 03 §6.12, Figma `92:2`~`92:96`. 동네 기준은 법정동(2026-12-23 사용자 결정).
// ══════════════════════════════════════════════════════════════
// 제목 · 뒤로 가기는 쓰는 화면이 그린다. 한 번에 한 곳을 골라 onConfirm으로 돌려준다.
'use client';

import { useEffect, useState } from 'react';

import { MagnifyingGlassIcon, MapPinIcon, XMarkIcon } from '@heroicons/react/24/outline';

import { useGetNeighborhoodsSearch } from '@gilnyang/api/user';
import { RegionPreview } from '@gilnyang/map';
import { Button, EmptyState, enqueueSnackbar, ErrorState, useCharLimit } from '@gilnyang/ui';

import * as styles from './NeighborhoodSearch.css';

export type NeighborhoodSearchMode = 'select-1-or-2' | 'change-one' | 'add-second';

export interface NeighborhoodRegion {
  regionCode: string;
  regionName: string;
  lat: number;
  lng: number;
}

/** 이미 고른(가진) 동네. 목록에서 흐리게 보이고 다시 고를 수 없다. */
export interface ExistingNeighborhood {
  regionCode: string;
  slot: 1 | 2;
}

export interface NeighborhoodSearchProps {
  /** 버튼 · 안내 문구를 정한다. */
  mode: NeighborhoodSearchMode;
  existing?: ExistingNeighborhood[];
  /** 고른 동네. 지금은 항상 1곳을 담는다. */
  onConfirm: (regions: NeighborhoodRegion[]) => void;
  /** 저장 중이면 true (버튼 연타 방지) */
  submitting?: boolean;
  className?: string;
}

const QUERY_MAX_LENGTH = 30;
const DEBOUNCE_MS = 300;

const MODE_TEXT: Record<NeighborhoodSearchMode, { button: string; note: string; slot: string }> = {
  'select-1-or-2': {
    button: '이 동네로 설정하기',
    note: '활동 동네는 동네별로 설정한 날부터 14일 동안 바꿀 수 없어요.',
    slot: '거점',
  },
  'change-one': {
    button: '이 동네로 바꾸기',
    note: '진행 중인 급식 SOS와 내가 등록한 밥자리는 그대로 남아요.',
    slot: '활동 동네',
  },
  'add-second': {
    button: '이 동네로 추가하기',
    note: '동네는 최대 2곳까지 정할 수 있어요.',
    slot: '활동 동네',
  },
};

interface SearchResult extends NeighborhoodRegion {
  addressName: string;
}

/** 검색어와 같은 부분만 강조한다. */
function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const start = keyword ? text.indexOf(keyword) : -1;
  if (start < 0) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark className={styles.mark}>{keyword}</mark>
      {text.slice(start + keyword.length)}
    </>
  );
}

export function NeighborhoodSearch({
  mode,
  existing = [],
  onConfirm,
  submitting = false,
  className,
}: NeighborhoodSearchProps) {
  const [text, setText] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const { inputProps } = useCharLimit<HTMLInputElement>({
    max: QUERY_MAX_LENGTH,
    value: text,
    onChange: setText,
  });

  // 입력을 멈춘 뒤에 검색한다(글자마다 카카오를 부르지 않도록).
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const search = useGetNeighborhoodsSearch(
    { q: keyword },
    { query: { enabled: keyword !== '', retry: false, staleTime: 60_000 } },
  );

  const root = [styles.root, className].filter(Boolean).join(' ');
  const { button, note, slot: slotName } = MODE_TEXT[mode];

  if (selected) {
    const { addressName, ...region } = selected;
    return (
      <div className={root}>
        <button type="button" className={styles.searchBox} onClick={() => setSelected(null)}>
          <MagnifyingGlassIcon className={styles.icon} aria-hidden="true" />
          <span className={styles.selectedName}>{addressName}</span>
        </button>
        <RegionPreview center={{ lat: region.lat, lng: region.lng }} />
        <p className={styles.description}>
          이 동네 중심으로 반경 3km 이내의 비밀 밥자리와 아픈 아이 긴급 제보를 볼 수 있어요.
        </p>
        <p className={styles.note}>{note}</p>
        <div className={styles.footer}>
          <Button fullWidth loading={submitting} onClick={() => onConfirm([region])}>
            {button}
          </Button>
        </div>
      </div>
    );
  }

  const renderBody = () => {
    if (text.trim() === '') {
      return (
        <section className={styles.guide}>
          <h2 className={styles.guideTitle}>이렇게 검색해 보세요</h2>
          <ul className={styles.guideList}>
            <li>동네 이름 (예: 연남동, 성수동)</li>
            <li>도로명·지번 주소 (예: 월드컵북로 21)</li>
          </ul>
          <p className={styles.guideNote}>
            주소로 검색해도 해당 동네(법정동)만 저장돼요. 정확한 위치는 저장하지 않아요.
          </p>
        </section>
      );
    }
    if (search.isError) {
      return <ErrorState onRetry={() => void search.refetch()} retrying={search.isFetching} />;
    }
    if (!search.data) {
      return (
        <p className={styles.count} role="status">
          검색 중이에요
        </p>
      );
    }

    const regions = search.data.regions;
    if (regions.length === 0) {
      return (
        <EmptyState
          title="🔍 검색 결과가 없어요"
          description="동네 이름이나 주소를 다시 확인해 주세요. 예: 연남동, 성수동"
        />
      );
    }

    return (
      <>
        <p className={styles.count} role="status">
          검색 결과 {regions.length}건
        </p>
        <ul className={styles.list}>
          {regions.map((region) => {
            const taken = existing.find((item) => item.regionCode === region.regionCode);
            return (
              <li key={region.regionCode} className={styles.item}>
                <button
                  type="button"
                  className={styles.row}
                  aria-disabled={taken ? true : undefined}
                  onClick={() => {
                    if (taken) {
                      enqueueSnackbar('이미 설정한 동네예요. 다른 동네를 선택해 주세요.');
                      return;
                    }
                    setSelected(region);
                  }}
                >
                  <span className={styles.pin} aria-hidden="true">
                    <MapPinIcon className={styles.icon} />
                  </span>
                  <span className={styles.texts}>
                    <span className={taken ? styles.nameTaken : styles.name}>
                      <Highlight text={region.addressName} keyword={keyword} />
                    </span>
                    <span className={styles.sub}>{region.addressName} 일대</span>
                  </span>
                  {taken && (
                    <span className={styles.badge}>
                      {slotName} {taken.slot}로 설정됨
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  };

  return (
    <div className={root}>
      <div className={styles.searchBox}>
        <MagnifyingGlassIcon className={styles.icon} aria-hidden="true" />
        <input
          {...inputProps}
          className={styles.input}
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          aria-label="동네 검색"
          placeholder="동네 이름 또는 주소를 검색해 보세요"
        />
        {text && (
          <button
            type="button"
            className={styles.clear}
            aria-label="검색어 지우기"
            onClick={() => {
              setText('');
              setKeyword('');
            }}
          >
            <XMarkIcon className={styles.clearIcon} />
          </button>
        )}
      </div>
      {renderBody()}
    </div>
  );
}
