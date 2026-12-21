// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 사진 업로드 호출
// 📍 이 파일: apps/web/src/lib/upload-image.ts
// 🔨 상태: 구현 — 공용 `axiosInstance`(@gilnyang/api)와 `PostUploadsImagesDtoPurpose`(@gilnyang/api/user) 사용.
//   (orval `postUploadsImages`는 Swagger DTO에 `file` 필드가 없어 직접 FormData로 전송한다.)
// 🔗 협력 및 연결 — components/PhotoUploader, packages/api/src/client/axios-instance.ts(A).
// 📚 근거 — 02 §6.1, 06 공용 업로드, 07 §4(axios 인스턴스 1개).
//
// POST /api/v1/uploads/images | 파일 필드 `file`, `purpose` 선택 → 응답 `{ key }`(비공개 S3 키)
import { axiosInstance } from '@gilnyang/api';
import type { PostUploadsImagesDtoPurpose } from '@gilnyang/api/user';

export type UploadPurpose = PostUploadsImagesDtoPurpose;

/** 사진 1장을 올리고 S3 키를 돌려준다. */
export async function uploadImage(file: Blob, purpose?: UploadPurpose): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  if (purpose) form.append('purpose', purpose);

  const { data } = await axiosInstance.post<{ key: string }>('/api/v1/uploads/images', form);
  return data.key;
}
