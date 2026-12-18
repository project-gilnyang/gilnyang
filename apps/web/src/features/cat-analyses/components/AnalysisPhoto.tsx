// ══════════════════════════════════════════════════════════════
// 👤 담당: B — 분석 화면 사진 미리보기 (㉜-1 · ㉜-2 · ㉜-3)
// 📍 이 파일: apps/web/src/features/cat-analyses/components/AnalysisPhoto.tsx
// 🔨 상태: Figma `147:275` 기준. 260×260 회색 칸 + 네 모서리 괄호 + 둘레 🐾.
//   - `scanning`: 주황 괄호 + 위아래로 움직이는 스캔 줄(㉜-1). 움직임 줄이기 설정이면 멈춘다.
//   - `muted`: 회색 괄호 + 사진 45%(㉜-2 · ㉜-3).
//   시안은 누끼 사진을 보여 주지만, 분석 중에는 누끼가 아직 없어 고른 사진을 그대로 채워 보여 준다(02 §6.3 "사진 미리보기").
// ══════════════════════════════════════════════════════════════
import * as styles from './AnalysisPhoto.css';

export interface AnalysisPhotoProps {
  /** 고른 사진의 미리보기 주소(`blob:`). 변환 중이면 null */
  src: string | null;
  tone: 'scanning' | 'muted';
}

const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const;

export function AnalysisPhoto({ src, tone }: AnalysisPhotoProps) {
  return (
    <div className={styles.wrap}>
      <span className={styles.paw({ position: 'left' })} aria-hidden>
        🐾
      </span>
      <span className={styles.paw({ position: 'rightTop' })} aria-hidden>
        🐾
      </span>
      <span className={styles.paw({ position: 'rightBottom' })} aria-hidden>
        🐾
      </span>

      <div className={styles.box}>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element -- blob: 주소라 next/image를 쓸 수 없다
          <img src={src} alt="고른 고양이 사진" className={styles.photo({ tone })} />
        )}
        {tone === 'scanning' && (
          <>
            <span className={styles.scanGlow} aria-hidden />
            <span className={styles.scanLine} aria-hidden />
          </>
        )}
        {CORNERS.map((corner) => (
          <span key={corner} className={styles.bracket({ corner, tone })} aria-hidden />
        ))}
      </div>
    </div>
  );
}
