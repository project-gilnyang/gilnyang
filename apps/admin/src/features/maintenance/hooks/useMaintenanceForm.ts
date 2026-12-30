// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 어드민 `A5` 점검 설정 폼의 상태와 저장 로직
// 📍 이 파일: apps/admin/src/features/maintenance/hooks/useMaintenanceForm.ts
// 🔨 상태: 구현(2026-12-24)
// 🔗 협력 및 연결 — components/MaintenanceForm.tsx·MaintenancePreview.tsx(화면), @gilnyang/api/admin(훅·zod),
//                   @gilnyang/shared(시각 변환·미리보기 문구), @gilnyang/ui(useCharLimit·스낵바)
// 📚 근거 — 01 §7.3(`A5`: 즉시 적용·문구 100자·시작/종료는 둘 다 있을 때만 표시), 서버 PutMaintenanceDto
//
// 이 파일이 하는 일
//   1) 서버에 저장돼 있는 설정(`saved`)으로 폼을 채워요(점검 켬/끔, 시작, 종료, 안내 문구).
//   2) 입력값을 서버 요청 모양(`PUT /maintenance`)으로 바꿔서 저장해요.
//        - 시작·종료: 입력칸은 `2026-12-03T02:00`(한국 시간) → 서버는 `2026-12-03T02:00:00+09:00`
//        - 안내 문구: 앞뒤 공백을 지우고 비면 null
//   3) 종료가 시작보다 앞서는지 미리 검사해서(서버 400과 같은 규칙) 저장 버튼을 막아요.
//   4) 오른쪽 미리보기에 쓸 값(문구·시간 상자)을 입력 중인 값으로 만들어요.
//   5) 저장에 성공하면 캐시(`GET /maintenance`)를 저장된 값으로 바꾸고 폼도 그 값으로 맞춰요.
'use client';

import { useController, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import {
  getGetMaintenanceQueryKey,
  usePutMaintenance,
  type ErrorResponseDto,
  type GetAdminMaintenanceResponseDto,
  type PutMaintenanceDto,
} from '@gilnyang/api/admin';
import { PutMaintenanceBody } from '@gilnyang/api/admin/zod';
import {
  MAINTENANCE_DEFAULT_MESSAGE,
  TEXT_LENGTH,
  formatMaintenancePeriod,
  isoToKstInputValue,
  kstInputValueToIso,
} from '@gilnyang/shared';
import { enqueueSnackbar, useCharLimit } from '@gilnyang/ui';

import {
  PERIOD_ORDER_ERROR,
  SAVE_FALLBACK_ERROR,
  SAVE_SUCCESS,
  SAVE_SUCCESS_OFF,
  SAVE_SUCCESS_ON,
} from '../constants';

/** 화면 입력칸이 들고 있는 값이에요. 시각은 시간대 없는 한국 시간 문자열(`2026-12-03T02:00`)이고, 없으면 빈 문자열이에요. */
interface MaintenanceFormValues {
  isActive: boolean;
  startAt: string;
  endAt: string;
  message: string;
}

/** 서버 응답 → 입력칸 값 */
function toFormValues(saved: GetAdminMaintenanceResponseDto): MaintenanceFormValues {
  return {
    isActive: saved.isActive,
    startAt: isoToKstInputValue(saved.startAt),
    endAt: isoToKstInputValue(saved.endAt),
    message: saved.message ?? '',
  };
}

/** 입력칸 값 → 서버 요청(`PUT`은 네 필드를 모두 보내요. 값이 없으면 null) */
function toPutBody(values: MaintenanceFormValues): PutMaintenanceDto {
  return {
    isActive: values.isActive,
    startAt: kstInputValueToIso(values.startAt),
    endAt: kstInputValueToIso(values.endAt),
    message: values.message.trim() || null,
  };
}

/** 종료 시점이 시작 시점보다 앞서는지 확인해요(날짜까지 포함해서 비교하므로 밤 10시 ~ 새벽 2시처럼 날짜가 넘어가면 정상이에요). */
function isPeriodReversed(startAt: string | null, endAt: string | null): boolean {
  return startAt !== null && endAt !== null && Date.parse(endAt) < Date.parse(startAt);
}

/** 서버가 준 400 문구가 있으면 그대로 보여 주고, 아니면 기본 문구예요(401은 전역 처리가 로그인 화면으로 보내요).
 * HTTP 오류이고(보통 맞음) 400 에러인지 확인
 */
function readSaveErrorMessage(error: unknown): string {
  if (isAxiosError<ErrorResponseDto>(error) && error.response?.status === 400) {
    const message = error.response.data?.message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return SAVE_FALLBACK_ERROR;
}

//여기가 진짜 대표 함수
export function useMaintenanceForm(saved: GetAdminMaintenanceResponseDto) {
  const queryClient = useQueryClient();
  const { control, handleSubmit, reset } = useForm<MaintenanceFormValues>({
    defaultValues: toFormValues(saved),
  });

  // 입력칸마다 react-hook-form과 이어 줘요(value·onChange·onBlur·ref).
  //useController: react-hook-form의 훅으로 input처럼 form 에 입력값을 연결되지 않는 요소
  //토글 스위치, 안내문구, 시작종료 시간 설정 을 useController로 연결한다
  //name, control을 인자로 넣고 -> field(value, onChange, onBlur, ref, name)을 돌려받는다
  const { field: isActiveField } = useController({ name: 'isActive', control });
  const { field: startAtField } = useController({ name: 'startAt', control });
  const { field: endAtField } = useController({ name: 'endAt', control });
  const { field: messageField } = useController({ name: 'message', control });

  // 안내 문구는 이모지 1개를 1자로 세어 100자까지만 입력돼요(서버 GraphemeLength와 같은 규칙).
  const messageLimit = useCharLimit<HTMLTextAreaElement>({
    ...messageField,
    max: TEXT_LENGTH.maintenanceMessage.max,
  });

  // 입력 중인 값으로 검사·미리보기를 계산해요. (미리보기 화면을 구현하기 위함 검사값)
  const values = useWatch({ control }) as MaintenanceFormValues; //useWatch: value가 바뀌면 화면 리렌더
  const body = toPutBody(values); //입력값 4개 body: 모두 아래에 연결
  const periodReversed = isPeriodReversed(body.startAt, body.endAt); //시작 종료 시각 검사
  const isOneSided = (body.startAt === null) !== (body.endAt === null); //시작, 종료 시각 둘 중 하나 빠졌는지
  const isValid = PutMaintenanceBody.safeParse(body).success && !periodReversed;

  //networkMode: 'alwats" = 점검 중 설정을 저장하다가 네트워크오류가 발생한경우 멈춰있는 상태를 대비하고 바로 오류를 던진다
  const { mutateAsync, isPending } = usePutMaintenance({ mutation: { networkMode: 'always' } });

  const submit = handleSubmit(async (formValues) => {
    if (isPending) return;
    //입력값 가져오기
    const putBody = toPutBody(formValues);

    //시각 오류 날 경우 바로 종료
    if (isPeriodReversed(putBody.startAt, putBody.endAt)) return;

    try {
      //작업이 DB에도 갱신되어야하므로 순차적으로 일어나야됨 따라서 mutateAsync를 사용
      const result = await mutateAsync({ data: putBody });
      // 서버가 돌려준 값이 "저장된 값"이라서 캐시와 폼을 모두 그 값으로 맞춰요(문구 공백 정리 등).
      //서버에 저장된 값을 돌려받고 그 값을 다른 곳에서도 사용하므로 캐시에 저장함
      queryClient.setQueryData(getGetMaintenanceQueryKey(), result);
      reset(toFormValues(result)); //reset(): 입력 칸을 서버에서 준 값으로 맞춰준다
      if (result.isActive) enqueueSnackbar(SAVE_SUCCESS_ON);
      else enqueueSnackbar(saved.isActive ? SAVE_SUCCESS_OFF : SAVE_SUCCESS);
    } catch (error) {
      enqueueSnackbar(readSaveErrorMessage(error));
    }
  });

  return {
    isActiveField,
    startAtField,
    endAtField,
    messageField,
    messageLimit,
    periodError: periodReversed ? PERIOD_ORDER_ERROR : null,
    isOneSided,
    canSubmit: isValid && !isPending,
    isSaving: isPending,
    submit,
    /** 오른쪽 미리보기에 쓰는 값이에요(사용자 `㊽-1`과 같은 규칙). */
    preview: {
      message: values.message.trim() ? values.message : MAINTENANCE_DEFAULT_MESSAGE,
      period: periodReversed ? null : formatMaintenancePeriod(body.startAt, body.endAt),
    },
  };
}
