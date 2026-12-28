import { useRef, useState } from 'react';
import type { AdminApplicationImageDto } from '@gilnyang/api/admin';
import { Button, SafeImage } from '@gilnyang/ui';
import * as styles from './GuardianApplicationDetail.css';

export function EvidenceGallery({ images }: { images: AdminApplicationImageDto[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // 갱신된 서명 URL을 그대로 사용하도록 선택한 위치만 보관한다.
  const [selected, setSelected] = useState<number | null>(null);
  const image = selected === null ? undefined : images[selected];
  return (
    <section className={styles.panel}>
      <h2 className={styles.heading}>증빙 사진 {images.length}장</h2>
      <div className={styles.gallery}>
        {images.map(({ sortOrder, url }, index) => (
          <button
            key={sortOrder}
            type="button"
            className={styles.photo}
            aria-label={`증빙 사진 ${sortOrder} 크게 보기`}
            aria-haspopup="dialog"
            onClick={(event) => {
              triggerRef.current = event.currentTarget;
              setSelected(index);
              dialogRef.current?.showModal();
            }}
          >
            <SafeImage src={url} alt={`증빙 사진 ${sortOrder}`} />
          </button>
        ))}
      </div>
      <p className={styles.hint}>사진을 누르면 크게 볼 수 있어요.</p>
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label="증빙 사진"
        onClose={() => {
          setSelected(null);
          triggerRef.current?.focus();
        }}
      >
        {image && (
          <SafeImage
            className={styles.enlarged}
            src={image.url}
            alt={`증빙 사진 ${image.sortOrder}`}
          />
        )}
        <div className={styles.close}>
          <Button
            type="button"
            appearance="admin"
            variant="secondary"
            size="md"
            onClick={() => dialogRef.current?.close()}
          >
            닫기
          </Button>
        </div>
      </dialog>
    </section>
  );
}
