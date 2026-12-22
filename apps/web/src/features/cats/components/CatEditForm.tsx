'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — ㉝-1 고양이 정보 수정 폼 (PATCH /cats/:catId)
// 📍 이 파일: apps/web/src/features/cats/components/CatEditForm.tsx
// 📚 근거 — 02 §6.9, Figma ㉝-1 `280:414`.
// ══════════════════════════════════════════════════════════════
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeftIcon, MapPinIcon, SparklesIcon } from '@heroicons/react/24/outline';

import {
  getGetCatsMineQueryKey,
  getGetCatsCatIdQueryKey,
  usePatchCatsCatId,
  type GetCatsCatIdResponseDto,
} from '@gilnyang/api/user';
import { COAT_DISPLAYS, CatCardArt, type EarCutStatus } from '@gilnyang/cat-card';
import { LocationPicker, StaticMap, type LocationPickerResult } from '@gilnyang/map';
import { TEXT_LENGTH, toKst } from '@gilnyang/shared';
import { NotFoundPage, enqueueSnackbar, useCharLimit } from '@gilnyang/ui';

import { useCatDetail } from '../hooks/useCatDetail';
import * as styles from './CatRegisterForm.css';
import {
  COAT_GROUPS,
  EAR_CUT_OPTIONS,
  findCoatDisplay,
  formatAttribute,
  sliceGraphemes,
} from './cat-form.constants';

export interface CatEditFormProps {
  catId: number;
  initialCat: GetCatsCatIdResponseDto | null;
}

export function CatEditForm({ catId, initialCat }: CatEditFormProps) {
  const router = useRouter();
  const { data: cat, isLoading } = useCatDetail(catId, initialCat ?? undefined);
  const redirectedRef = useRef(false);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(`/cats/${catId}`);
  };

  useEffect(() => {
    if (!cat || cat.isMine || redirectedRef.current) return;
    redirectedRef.current = true;
    enqueueSnackbar('내가 등록한 카드만 수정할 수 있어요.');
    router.replace(`/cats/${catId}`);
  }, [cat, catId, router]);

  if (!cat) {
    if (isLoading) {
      return (
        <div style={{ padding: 24, textAlign: 'center' }}>고양이 정보를 불러오는 중이에요...</div>
      );
    }
    return <NotFoundPage renderLink={(props) => <Link {...props} />} />;
  }

  if (!cat.isMine) {
    return null;
  }

  return <CatEditInnerForm key={`${cat.id}-${cat.createdAt}`} cat={cat} onBack={handleBack} />;
}

function CatEditInnerForm({ cat, onBack }: { cat: GetCatsCatIdResponseDto; onBack: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const patchMutation = usePatchCatsCatId();

  const [name, setName] = useState(() => sliceGraphemes(cat.name, TEXT_LENGTH.catName.max));
  const [coatCode, setCoatCode] = useState<string>(() => {
    const matched = findCoatDisplay(cat.coatCode);
    return matched?.code ?? COAT_DISPLAYS[0]?.code ?? 'CHEESE';
  });
  const [earCut, setEarCut] = useState<EarCutStatus>(cat.earCut);
  const [note, setNote] = useState(() =>
    sliceGraphemes(cat.note ?? '', TEXT_LENGTH.catGreeting.max),
  );
  // 위치를 새로 고르기 전에는 null. 저장할 때 바꾼 위치만 보낸다.
  const [pickedLocation, setPickedLocation] = useState<LocationPickerResult | null>(null);
  const location = pickedLocation ?? cat;
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const selectedCoat = findCoatDisplay(coatCode) ?? COAT_DISPLAYS[0];
  const nameLimit = useCharLimit<HTMLInputElement>({
    max: TEXT_LENGTH.catName.max,
    value: name,
    onChange: setName,
  });
  const noteLimit = useCharLimit<HTMLTextAreaElement>({
    max: TEXT_LENGTH.catGreeting.max,
    value: note,
    onChange: setNote,
  });
  const isNameValid = name.trim().length > 0 && nameLimit.count <= TEXT_LENGTH.catName.max;
  const canSubmit = Boolean(isNameValid && selectedCoat && !patchMutation.isPending);
  const createdLabel = toKst(cat.createdAt).format('YYYY.MM.DD');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !selectedCoat) return;

    try {
      await patchMutation.mutateAsync({
        catId: cat.id,
        data: {
          name: name.trim(),
          coatCode: selectedCoat.code,
          earCut,
          note: note.trim() || null,
          ...(pickedLocation && {
            lat: pickedLocation.lat,
            lng: pickedLocation.lng,
            regionName: pickedLocation.regionName,
          }),
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetCatsCatIdQueryKey(cat.id) }),
        queryClient.invalidateQueries({ queryKey: getGetCatsMineQueryKey() }),
      ]);
      enqueueSnackbar('냥이 정보를 수정했어요.');
      router.replace(`/cats/${cat.id}`);
    } catch {
      enqueueSnackbar('정보를 수정하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  return (
    <div className={styles.screen}>
      <div className={styles.hero}>
        <CatCardArt
          card={{
            name: name.trim(),
            attribute: selectedCoat?.attribute ?? cat.attribute,
            cutoutImageUrl: cat.cutoutImageUrl,
            artBgUrl: cat.artBgUrl ?? null,
          }}
        />
        <button
          type="button"
          className={styles.backButton}
          aria-label="상세 화면으로 돌아가기"
          onClick={onBack}
        >
          <ChevronLeftIcon width={20} height={20} />
        </button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <p className={styles.hint}>사진은 수정할 수 없어요.</p>

        <div className={styles.fieldGroup}>
          <div className={styles.labelRow}>
            <label htmlFor="cat-edit-name-input" className={styles.label}>
              ✏️ 이름 (필수)
            </label>
          </div>
          <input
            id="cat-edit-name-input"
            type="text"
            className={styles.textInput}
            placeholder="고양이 이름을 입력해 주세요"
            {...nameLimit.inputProps}
          />
          <p className={styles.counter}>
            {nameLimit.count} / {nameLimit.max}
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
                {formatAttribute(selectedCoat.attribute)} 속성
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
          <label htmlFor="cat-edit-note-input" className={styles.label}>
            💬 특징 &amp; 한 줄 안부 (선택)
          </label>
          <textarea
            id="cat-edit-note-input"
            className={styles.textarea}
            placeholder="오늘 아이의 모습이나 특징을 남겨 주세요"
            {...noteLimit.inputProps}
          />
          <p className={styles.counter}>
            {noteLimit.count} / {noteLimit.max}
          </p>
        </div>

        <div className={styles.sectionGroup}>
          <p className={styles.label}>📍 마주친 위치 (필수)</p>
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
              {location.regionName} 인근 ({createdLabel})
            </span>
          </div>
        </div>

        <button type="submit" className={styles.submitButton} disabled={!canSubmit}>
          <SparklesIcon width={22} height={22} />
          <span>{patchMutation.isPending ? '수정하는 중...' : '수정 완료'}</span>
        </button>
      </form>

      {isPickerOpen && (
        <div className={styles.pickerOverlay}>
          <LocationPicker
            title="마주친 위치"
            initial={location}
            onConfirm={(picked) => {
              setPickedLocation(picked);
              setIsPickerOpen(false);
            }}
            onClose={() => setIsPickerOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
