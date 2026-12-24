'use client';

// ══════════════════════════════════════════════════════════════
// 👤 담당: D — 집사 돌봄 탭 안내 (`㉔`, 승급 A · B 입구)
// 📍 이 파일: apps/web/src/features/care-logs/components/CareGuideView.tsx
// 🔨 상태: 구현(2026-12-24) — 문구는 Figma 그대로. 승급 B(`/guardian/apply`)는 아직 빈 화면(다음 단계).
//    features끼리 import하지 않으려고 승급 화면은 주소로만 연결해요.
// 📚 정책 04 §6.14 · Figma `㉔` 96:115
// ══════════════════════════════════════════════════════════════
import { useRouter } from 'next/navigation';

import { Button } from '@gilnyang/ui';

import { CareTabHeader } from '@/components/CareTabHeader';

import * as styles from './CareGuideView.css';

const PROMOTION_A_HREF = '/guardian/invite-code';
const PROMOTION_B_HREF = '/guardian/apply';

const BENEFITS = [
  '•  반경 3km 내 비밀 밥자리 위치 공유',
  '•  다치거나 아픈 아이 긴급 구조 제보 확인',
  '•  부재 시 이웃 수호집사와 급식 SOS 인계',
] as const;

export function CareGuideView() {
  const router = useRouter();

  return (
    <>
      <CareTabHeader activeTab="care-logs" />
      <div className={styles.content}>
        <section className={styles.heroCard}>
          <h2 className={styles.heroTitle}>
            {'우리 동네 길고양이의 든든한 울타리,\n수호집사가 되어 주세요'}
          </h2>
          <ul className={styles.benefitList}>
            {BENEFITS.map((benefit) => (
              <li key={benefit} className={styles.benefit}>
                {benefit}
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.methods}>
          <h2 className={styles.methodsTitle}>수호집사 인증 방법</h2>

          <div className={styles.method}>
            <h3 className={styles.methodTitle}>초대 코드로 바로 시작하기</h3>
            <p className={styles.methodText}>
              기존 수호집사님께 받은 8자리 초대 코드를 입력하면 즉시 수호집사로 활동을 시작할 수
              있어요.
            </p>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => router.push(PROMOTION_A_HREF)}
            >
              초대 코드 입력
            </Button>
          </div>

          <hr className={styles.divider} />

          <div className={styles.method}>
            <h3 className={styles.methodTitle}>돌봄 활동 증빙으로 신청하기</h3>
            <p className={styles.methodText}>
              동네 아이들을 챙기고 계신 사진과 간단한 소개를 보내주시면 확인 후 승급해 드려요.
            </p>
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => router.push(PROMOTION_B_HREF)}
            >
              승급 심사 신청
            </Button>
          </div>
        </section>

        <p className={styles.footnote}>
          * 아이들의 안전을 위해 돌봄 정보는 인증된 수호집사에게만 비공개로 운영됩니다.
        </p>
      </div>
    </>
  );
}
