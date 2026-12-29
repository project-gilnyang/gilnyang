// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 프로필 수정(`MY5`~`MY6`) 순수 판단 함수
// 📍 이 파일: apps/web/src/features/users/profile-edit.ts
// 🔨 상태: 구현(2026-12-29). 화면·API를 모르는 함수만 둬서 입력값만으로 결과를 알 수 있어요.
// 🔗 협력 및 연결 — components/ProfileEditForm.tsx가 불러요.
// 📚 근거 — 정책 01 §6.4(닉네임 2~10자 · 한글/영문/숫자/밑줄, 저장 버튼은 "사진 또는 닉네임이 바뀌었을 때만" 활성),
//           PATCH /me/profile은 바뀐 것만 보내는 부분 수정(안 보내면 그대로, 사진 `null`이면 기본 이미지로)
// ══════════════════════════════════════════════════════════════
import type { PatchMeProfileRequestDto } from '@gilnyang/api/user';
import { NICKNAME_PATTERN, TEXT_LENGTH, countGraphemes } from '@gilnyang/shared';

/** 닉네임 입력 상태예요. `invalid-char`는 허용하지 않는 글자(공백·특수문자 등)가 들어간 경우예요. */
export type NicknameCheck = 'ok' | 'too-short' | 'invalid-char';

/**
 * 입력 중 바로 하는 검사예요(정책 01 §6.4: 글자 수·허용 문자는 프론트가, 중복·금칙어는 저장할 때 서버가).
 * 위 상한(10자)은 `useCharLimit`이 막아서 여기서는 최소 글자 수와 허용 문자만 봐요.
 */
export function checkNickname(nickname: string): NicknameCheck {
  if (nickname.length > 0 && !NICKNAME_PATTERN.test(nickname)) return 'invalid-char';
  if (countGraphemes(nickname) < TEXT_LENGTH.nickname.min) return 'too-short';
  return 'ok';
}

/**
 * 사진을 어떻게 바꿨는지예요.
 * - `undefined`: 바꾸지 않음(요청에 사진 필드를 넣지 않음)
 * - `string`: 새로 올린 사진의 S3 키
 * - `null`: 기본 이미지로 바꿈
 */
export type PhotoChange = string | null | undefined;

/**
 * 업로더가 알려 준 값을 "처음 상태와 비교한 변경"으로 바꿔요.
 * 처음부터 기본 이미지였는데 새 사진을 올렸다가 다시 기본 이미지로 돌린 경우(`null`)는 바뀐 게 없어요.
 */
export function toPhotoChange(hadPhoto: boolean, key: string | null): PhotoChange {
  if (key === null && !hadPhoto) return undefined;
  return key;
}

/** 서버로 보낼 요청 본문이에요. 바뀐 필드만 담아요. */
export function buildProfilePatch(input: {
  initialNickname: string;
  nickname: string;
  photoChange: PhotoChange;
}): PatchMeProfileRequestDto {
  const patch: PatchMeProfileRequestDto = {};
  if (input.nickname !== input.initialNickname) patch.nickname = input.nickname;
  if (input.photoChange !== undefined) patch.profileImageKey = input.photoChange;
  return patch;
}

/** 저장 버튼 활성 조건이에요: 닉네임이 규칙을 지키고, 사진이나 닉네임이 처음과 달라졌고, 업로드·저장 중이 아닐 때. */
export function canSaveProfile(input: {
  nicknameCheck: NicknameCheck;
  patch: PatchMeProfileRequestDto;
  uploading: boolean;
  saving: boolean;
}): boolean {
  const changed = input.patch.nickname !== undefined || input.patch.profileImageKey !== undefined;
  return input.nicknameCheck === 'ok' && changed && !input.uploading && !input.saving;
}
