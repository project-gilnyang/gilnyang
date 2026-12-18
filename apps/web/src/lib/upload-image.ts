// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 사진 업로드 호출
// 📍 이 파일: apps/web/src/lib/upload-image.ts
// 🔨 상태: 임시 구현 — A의 axios 인스턴스가 생기기 전까지 web의 axios를 직접 쓴다.
// 🔗 협력 및 연결 — components/PhotoUploader, packages/api/src/client/axios-instance.ts(A).
// 📚 근거 — 02 §6.1, 06 공용 업로드, 07 §4(axios 인스턴스 1개).
//
// POST /api/v1/uploads/images | 파일 필드 `file`, `purpose` 선택 → 응답 `{ key }`(비공개 S3 키)
// TODO(A): 공용 axios 인스턴스가 생기면 아래 `axios`를 그 인스턴스로 바꾼다.
//   지금은 401 갱신 · 503 · 정지 사용자(403 USER_SUSPENDED) 공통 처리가 없어 실패로만 끝난다.
import axios from 'axios';

/** 서버 `UPLOAD_PURPOSE`(apps/server/src/uploads/dto/post-uploads-images.dto.ts)와 같은 값. orval 생성 후 그 타입으로 바꾼다. */
export type UploadPurpose = 'PROFILE' | 'GUARDIAN_EVIDENCE' | 'FEEDING_SPOT';

/** 사진 1장을 올리고 S3 키를 돌려준다. */
export async function uploadImage(file: Blob, purpose?: UploadPurpose): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  if (purpose) form.append('purpose', purpose);

  const { data } = await axios.post<{ key: string }>('/api/v1/uploads/images', form, {
    withCredentials: true,
  });
  return data.key;
}
