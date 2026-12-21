'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 공용 PhotoUploader · ProfilePhotoUploader 미리보기 클라이언트
// 📍 이 파일: apps/web/src/app/ui-preview/photo-uploader/PhotoUploaderPreviewClient.tsx
// 🔨 상태: development 전용. 밥자리(3장·대표) · 증빙(5장) · 프로필(1장·시트) 동작과 반환 S3 키를 확인한다.
// ══════════════════════════════════════════════════════════════
import { useState } from 'react';

import { AppLayout, Button, enqueueSnackbar } from '@gilnyang/ui';

import { PhotoUploader, ProfilePhotoUploader } from '@/components/PhotoUploader';

export function PhotoUploaderPreviewClient() {
  const [spotKeys, setSpotKeys] = useState<string[]>([]);
  const [spotUploading, setSpotUploading] = useState(false);

  const [evidenceKeys, setEvidenceKeys] = useState<string[]>([]);
  const [evidenceUploading, setEvidenceUploading] = useState(false);

  const [profileKey, setProfileKey] = useState<string | null>(null);
  const [profileUploading, setProfileUploading] = useState(false);

  return (
    <AppLayout>
      <div style={{ display: 'grid', gap: 24, padding: '24px 16px 48px' }}>
        <header>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>사진 업로더 미리보기</h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '6px 0 0' }}>
            형식(JPG·PNG·WEBP·HEIC) · 20MB 검사 → 전처리 → <code>POST /api/v1/uploads/images</code>{' '}
            호출 및 공용 <code>Snackbar</code> 오류 안내를 확인합니다.
          </p>
        </header>

        <section style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
            1. 밥자리 사진 (최대 3장, 첫 장 대표)
          </h2>
          <PhotoUploader
            maxCount={3}
            purpose="FEEDING_SPOT"
            showRepresentative
            onChange={setSpotKeys}
            onUploadingChange={setSpotUploading}
            onError={enqueueSnackbar}
          />
          <Button
            disabled={spotUploading}
            onClick={() => enqueueSnackbar(`등록 키 ${spotKeys.length}개 준비됨`)}
          >
            {spotUploading ? '업로드 중...' : '등록하기 (예시 버튼)'}
          </Button>
          <pre
            style={{
              fontSize: 12,
              background: '#f3f4f6',
              padding: 12,
              borderRadius: 8,
              margin: 0,
              overflowX: 'auto',
            }}
          >
            {JSON.stringify({ uploading: spotUploading, keys: spotKeys }, null, 2)}
          </pre>
        </section>

        <section style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
            2. 수호집사 승급 증빙 (최대 5장)
          </h2>
          <PhotoUploader
            maxCount={5}
            purpose="GUARDIAN_EVIDENCE"
            onChange={setEvidenceKeys}
            onUploadingChange={setEvidenceUploading}
            onError={enqueueSnackbar}
          />
          <pre
            style={{
              fontSize: 12,
              background: '#f3f4f6',
              padding: 12,
              borderRadius: 8,
              margin: 0,
              overflowX: 'auto',
            }}
          >
            {JSON.stringify({ uploading: evidenceUploading, keys: evidenceKeys }, null, 2)}
          </pre>
        </section>

        <section style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
            3. 프로필 사진 (원형 + 바텀시트)
          </h2>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
            <ProfilePhotoUploader
              onChange={setProfileKey}
              onUploadingChange={setProfileUploading}
              onError={enqueueSnackbar}
            />
          </div>
          <pre
            style={{
              fontSize: 12,
              background: '#f3f4f6',
              padding: 12,
              borderRadius: 8,
              margin: 0,
              overflowX: 'auto',
            }}
          >
            {JSON.stringify({ uploading: profileUploading, key: profileKey }, null, 2)}
          </pre>
        </section>
      </div>
    </AppLayout>
  );
}
