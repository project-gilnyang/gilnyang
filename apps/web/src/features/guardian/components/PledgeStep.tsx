// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 연대 안내 단계 본문 (위저드 Step 1 · 승급 A · B Step 1 공용)
// 📍 이 파일: apps/web/src/features/guardian/components/PledgeStep.tsx
// 🔨 상태: 구현(2026-12-24) — 체크박스 없는 한 번 탭 동의(정책 04 §6.14). 문구는 Figma 그대로.
// 📚 Figma `㉕` 98:3 · 위저드 Step 1 79:2
// ══════════════════════════════════════════════════════════════
import { StepIntro } from './StepLayout';
import * as styles from './PledgeStep.css';

const PLEDGES = [
  {
    title: '1. 위치 및 사진 외부 유출 절대 금지',
    text: '비밀 밥자리(🍚)의 정확한 좌표와 배경 사진을 SNS·커뮤니티·지인에게 공유하지 않습니다.',
  },
  {
    title: '2. 생활권 반경 3km 이내만 열람',
    text: '등록한 활동 동네(최대 2곳) 반경 3km 내의 밥자리와 긴급 제보만 조회합니다.',
  },
  {
    title: '3. 유출·학대 적발 시 연대 책임',
    text: '규정 위반 시 계정 영구 정지 및 초대 코드를 발급한 수호집사에게도 연대 제재가 적용됩니다.',
  },
] as const;

export function PledgeStep() {
  return (
    <>
      <StepIntro
        title="📜 비밀 밥자리 위치 비공개 연대 안내"
        text="길냥이들의 안전한 급식 환경을 지키기 위해 아래 3가지 약속을 꼭 지켜주세요."
      />
      <ol className={styles.card}>
        {PLEDGES.map((pledge) => (
          <li key={pledge.title} className={styles.item}>
            <h3 className={styles.itemTitle}>{pledge.title}</h3>
            <p className={styles.itemText}>{pledge.text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

/** Step 1 하단 버튼 문구 */
export const PLEDGE_NEXT_LABEL = '동의하고 활동 동네 설정';
