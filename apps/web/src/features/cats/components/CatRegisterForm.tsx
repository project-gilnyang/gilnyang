'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉝ · ㉝-2 도감 정보 입력 폼
// 📍 이 파일: apps/web/src/features/cats/components/CatRegisterForm.tsx
// 🔨 상태: 구현 완료 — 폼 입력 · 글자 수 제한 · 모색 13종 · LocationPicker · POST /cats 연동.
// 🔗 협력 및 연결 — cats/api.ts, @gilnyang/cat-card, @gilnyang/map, @gilnyang/shared.
// 📚 근거 — 02 §6.6 · §6.7, Figma ㉝ `127:228` · ㉝-2 `630:674`.
// ══════════════════════════════════════════════════════════════
import { useState, type FormEvent } from 'react';
import { ChevronLeftIcon, MapPinIcon, SparklesIcon } from '@heroicons/react/24/outline';

import {
  COAT_DISPLAYS,
  CatCardArt,
  type CatAttribute,
  type CoatDisplay,
  type EarCutStatus,
} from '@gilnyang/cat-card';
import { LocationPicker, StaticMap, type LocationPickerResult } from '@gilnyang/map';
import { TEXT_LENGTH, countGraphemes, todayKst } from '@gilnyang/shared';

import { createCat, extractApiErrorCode, type CreatedCat } from '../api';
import * as styles from './CatRegisterForm.css';

export interface CatRegisterInitialAnalysis {
  analysisId: string;
  cutoutImageUrl: string;
  artBgUrl: string | null;
  suggested: {
    name: string | null;
    coatCode: string | null;
    attribute: CatAttribute | null;
    earCut: EarCutStatus | null;
    note: string | null;
  } | null;
}

export interface CatRegisterFormProps {
  analysis: CatRegisterInitialAnalysis;
  onBack: () => void;
  onExpired: () => void;
  onSuccess: (cat: CreatedCat) => void;
}

const COAT_GROUPS: ReadonlyArray<{ title: string; codes: readonly string[] }> = [
  { title: '줄무늬 계열', codes: ['CHEESE', 'MACKEREL', 'GRAY_TABBY'] },
  { title: '얼룩·삼색 계열', codes: ['TUXEDO', 'COW', 'CALICO', 'TORTOISE', 'PASTEL_CALICO'] },
  { title: '단색·포인트 계열', codes: ['ALL_BLACK', 'ALL_WHITE', 'CREAM', 'GRAY', 'POINT'] },
];

const ATTRIBUTE_LABELS: Record<CatAttribute, string> = {
  SUN: '☀️ 햇살 속성',
  FOREST: '🌿 숲 속성',
  WATER: '💧 물 속성',
  MOON: '🌙 달 속성',
};

const EAR_CUT_OPTIONS: ReadonlyArray<{ value: EarCutStatus; label: string }> = [
  { value: 'NONE', label: '😺 없음' },
  { value: 'YES', label: '✂️ 있음' },
  { value: 'UNKNOWN', label: '❓ 확인 불가' },
];

const graphemeSegmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

function sliceGraphemes(text: string, max: number): string {
  const segments = Array.from(graphemeSegmenter.segment(text), (item) => item.segment);
  return segments.length <= max ? text : segments.slice(0, max).join('');
}

function findCoatDisplay(code: string | null | undefined): CoatDisplay | undefined {
  if (!code) return undefined;
  return COAT_DISPLAYS.find((coat) => coat.code === code);
}

export function CatRegisterForm({ analysis, onBack, onExpired, onSuccess }: CatRegisterFormProps) {
  const [name, setName] = useState(() =>
    sliceGraphemes(analysis.suggested?.name ?? '', TEXT_LENGTH.catName.max),
  );
  const [coatCode, setCoatCode] = useState<string>(() => {
    const matched = findCoatDisplay(analysis.suggested?.coatCode);
    return matched?.code ?? COAT_DISPLAYS[0]?.code ?? 'CHEESE';
  });
  const [earCut, setEarCut] = useState<EarCutStatus>(analysis.suggested?.earCut ?? 'UNKNOWN');
  const [note, setNote] = useState(() =>
    sliceGraphemes(analysis.suggested?.note ?? '', TEXT_LENGTH.catGreeting.max),
  );
  const [location, setLocation] = useState<LocationPickerResult | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedCoat = findCoatDisplay(coatCode) ?? COAT_DISPLAYS[0];
  const nameCount = countGraphemes(name);
  const noteCount = countGraphemes(note);
  const isNameValid = name.trim().length > 0 && nameCount <= TEXT_LENGTH.catName.max;
  const canSubmit = Boolean(isNameValid && selectedCoat && location && !isSubmitting);
  const todayLabel = todayKst().replaceAll('-', '.');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !selectedCoat || !location) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const created = await createCat({
        analysisId: analysis.analysisId,
        name: name.trim(),
        coatCode: selectedCoat.code,
        earCut,
        note: note.trim() || null,
        lat: location.lat,
        lng: location.lng,
        regionName: location.regionName,
        isEmergency,
      });
      onSuccess(created);
    } catch (error) {
      const code = extractApiErrorCode(error);
      if (code === 'ANALYSIS_EXPIRED') {
        onExpired();
        return;
      }
      if (code === 'ANALYSIS_ALREADY_USED') {
        setErrorMessage('이미 도감에 등록된 사진이에요.');
        return;
      }
      setErrorMessage('카드를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.screen}>
      <div className={styles.hero}>
        <CatCardArt
          card={{
            name: name.trim(),
            attribute: selectedCoat?.attribute ?? 'SUN',
            cutoutImageUrl: analysis.cutoutImageUrl,
            artBgUrl: analysis.artBgUrl,
          }}
        />
        <button
          type="button"
          className={styles.backButton}
          aria-label="사진 다시 고르기"
          onClick={onBack}
        >
          <ChevronLeftIcon width={20} height={20} />
        </button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.fieldGroup}>
          <div className={styles.labelRow}>
            <label htmlFor="cat-name-input" className={styles.label}>
              ✏️ 이름 (필수)
            </label>
          </div>
          <input
            id="cat-name-input"
            type="text"
            className={styles.textInput}
            value={name}
            placeholder="고양이 이름을 입력해 주세요"
            onChange={(event) =>
              setName(sliceGraphemes(event.target.value, TEXT_LENGTH.catName.max))
            }
          />
          <p className={styles.counter}>
            {nameCount} / {TEXT_LENGTH.catName.max}
          </p>
        </div>

        <div className={styles.coatSection}>
          <div className={styles.labelRow}>
            <p className={styles.label}>🐾 모색 (필수)</p>
            <span className={styles.hint}>13종 중 선택</span>
          </div>

          {COAT_GROUPS.map((group) => (
            <div key={group.title} className={styles.fieldGroup}>
              <p className={styles.subLabel}>{group.title}</p>
              <div className={styles.chipGrid}>
                {group.codes.map((code) => {
                  const coat = findCoatDisplay(code);
                  if (!coat) return null;
                  const selected = selectedCoat?.code === coat.code;
                  return (
                    <button
                      key={coat.code}
                      type="button"
                      className={styles.chip({ selected })}
                      aria-pressed={selected}
                      onClick={() => setCoatCode(coat.code)}
                    >
                      {coat.emoji} {coat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {selectedCoat && (
            <div className={styles.coatDetail}>
              <div className={styles.coatDetailText}>
                <span className={styles.coatDetailName}>
                  {selectedCoat.emoji} {selectedCoat.name}
                </span>
                <span className={styles.coatDetailDesc}>{selectedCoat.description}</span>
              </div>
              <span className={styles.attributeBadge({ attribute: selectedCoat.attribute })}>
                {ATTRIBUTE_LABELS[selectedCoat.attribute]}
              </span>
            </div>
          )}
        </div>

        <div className={styles.sectionGroup}>
          <p className={styles.label}>👂 귀컷 여부 (필수)</p>
          <div className={styles.earChipRow}>
            {EAR_CUT_OPTIONS.map((option) => {
              const selected = earCut === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={styles.chip({ selected, fullWidth: true })}
                  aria-pressed={selected}
                  onClick={() => setEarCut(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="cat-note-input" className={styles.label}>
            💬 특징 &amp; 한 줄 안부 (선택)
          </label>
          <textarea
            id="cat-note-input"
            className={styles.textarea}
            value={note}
            placeholder="오늘 아이의 모습이나 특징을 남겨 주세요"
            onChange={(event) =>
              setNote(sliceGraphemes(event.target.value, TEXT_LENGTH.catGreeting.max))
            }
          />
          <p className={styles.counter}>
            {noteCount} / {TEXT_LENGTH.catGreeting.max}
          </p>
        </div>

        <div className={styles.sectionGroup}>
          <p className={styles.label}>📍 마주친 위치 (필수)</p>
          {location ? (
            <>
              <div className={styles.mapBox}>
                <StaticMap
                  lat={location.lat}
                  lng={location.lng}
                  ariaLabel="선택한 마주친 위치 미리보기"
                  onClick={() => setIsPickerOpen(true)}
                  actionLabel="위치 바꾸기"
                />
              </div>
              <div className={styles.locationMeta}>
                <MapPinIcon width={18} height={18} />
                <span>
                  {location.regionName} 인근 ({todayLabel})
                </span>
              </div>
            </>
          ) : (
            <button
              type="button"
              className={styles.emptyMapButton}
              onClick={() => setIsPickerOpen(true)}
            >
              <MapPinIcon width={20} height={20} />
              <span>마주친 위치를 골라 주세요</span>
            </button>
          )}
        </div>

        <label className={styles.urgentRow}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={isEmergency}
            onChange={(event) => setIsEmergency(event.target.checked)}
          />
          <span className={styles.urgentText}>
            <span className={styles.urgentTitle}>아이가 다쳤거나 아파 보여요</span>
            <span className={styles.urgentDesc}>
              마주친 위치 반경 3km 안의 <span className={styles.urgentHighlight}>수호집사</span>에게
              도움 요청이 발송돼요
            </span>
          </span>
        </label>

        {errorMessage && (
          <p className={styles.errorBanner} role="alert">
            {errorMessage}
          </p>
        )}

        <button type="submit" className={styles.submitButton} disabled={!canSubmit}>
          <SparklesIcon width={22} height={22} />
          <span>{isSubmitting ? '카드 만드는 중...' : '카드 수집하고 안부 올리기'}</span>
        </button>
      </form>

      {isPickerOpen && (
        <div className={styles.pickerOverlay}>
          <LocationPicker
            title="마주친 위치"
            initial={location ?? undefined}
            onConfirm={(picked) => {
              setLocation(picked);
              setIsPickerOpen(false);
            }}
            onClose={() => setIsPickerOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
