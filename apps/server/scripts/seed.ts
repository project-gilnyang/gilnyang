// ══════════════════════════════════════════════════════════════
// 👤 담당: A — 개발 시드; 운영 데이터 금지
// 📍 이 파일: apps/server/scripts/seed.ts (Prisma 8 구조에 맞춰 prisma/에서 이동)
// 🔨 상태: 구현(2026-12-17) — 사용자 3명(집사·수호집사·정지)과 운영자 1명을 넣어요.
//          각 담당(B·C·D)의 테스트 데이터는 각자 시드를 추가해요(정책 01 개발용 로그인 우회).
// 🔗 협력 및 연결 — src/prisma/contract.prisma(User·Admin), common/guards/dev-user.ts(DEV_USER).
// 📚 근거 — 01 개발용 로그인 우회·시드, ERD users·admins.
//
// 🧭 사용법 (SSM 터널을 연 상태에서, apps/server 폴더에서)
//    1. .env.development에 SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD를 넣어요(로컬 전용, 커밋·SSM 등록 금지).
//    2. pnpm seed
//    3. 출력된 집사 id가 1이 아니면 common/guards/dev-user.ts의 DEV_USER.id를 맞춰요.
//
// 🔒 안전장치
//    - NODE_ENV=development일 때만 실행해요(운영 DB 보호).
//    - 이미 있으면 건너뛰어요(여러 번 실행해도 안전). 삭제·초기화는 하지 않아요.
//    - 한 트랜잭션으로 넣어서 중간에 실패하면 전부 되돌려요.
//    - 비밀번호·해시는 출력하지 않아요.
//    - 시드 사용자는 provider='dev'라서 실제 카카오·네이버 계정과 겹치지 않아요.
//      지울 때는 provider='dev'인 사용자만 고르면 돼요.

import postgres from '@prisma/orm-postgres/runtime';
import postgis from '@prisma/orm-extension-postgis/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import contractJson from '../src/prisma/contract.json' with { type: 'json' };
import type { Contract } from '../src/prisma/contract.js';

// 시드 전용 환경변수 검증. 서버(env.validation.ts)는 이 값을 읽지 않아요.
// 이메일·비밀번호 규칙은 중프(bias-photo)의 auth.dto.js를 참고했어요.
// 이메일은 admins.email(varchar 120)에 맞춰 120자 이하예요.
const seedEnvSchema = z.object({
  NODE_ENV: z.literal('development', {
    error: '시드는 NODE_ENV=development에서만 실행해요.',
  }),
  DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
  SEED_ADMIN_EMAIL: z
    .email('유효한 이메일 형식이 아니에요.')
    .toLowerCase()
    .max(120, '120자 이하여야 해요.'),
  SEED_ADMIN_PASSWORD: z
    .string({ error: '필수예요.' })
    .min(8, '8자 이상이어야 해요.')
    .max(12, '12자 이하여야 해요.')
    .regex(/[A-Za-z]/, '영문을 1자 이상 포함해야 해요.')
    .regex(/\d/, '숫자를 1자 이상 포함해야 해요.'),
});

// bcrypt 비용. 높을수록 해시가 느려서 무차별 대입에 강해요.
const BCRYPT_ROUNDS = 10;

// 시드 사용자를 구분하는 값. 실제 소셜 로그인(kakao·naver)과 겹치지 않아요.
const SEED_PROVIDER = 'dev';

// 시드 사용자 한 명에 필요한 값을 한곳에 모아요. 값은 contract.prisma의 UserRole·UserStatus·PromotionType과 같아요.
//   label: 터미널 로그에만 쓰는 이름(DB에 저장하지 않아요)
//   promotionType이 있으면 수호집사로 승격한 시각(promotedAt)을, status가 SUSPENDED면 정지 시각(suspendedAt)을 지금으로 넣어요.
type SeedUser = {
  label: string;
  socialId: string;
  nickname: string;
  role: 'BUTLER' | 'GUARDIAN_BUTLER';
  status: 'ACTIVE' | 'SUSPENDED';
  promotionType?: 'EVIDENCE';
};

// 집사를 맨 앞에 둬서 빈 테이블이면 id 1이 돼요(DEV_USER.id와 맞추기 위해).
const SEED_USERS: readonly SeedUser[] = [
  {
    label: '집사',
    socialId: 'seed-butler',
    nickname: '테스트집사',
    role: 'BUTLER',
    status: 'ACTIVE',
  },
  {
    label: '수호집사',
    socialId: 'seed-guardian',
    nickname: '테스트수호',
    role: 'GUARDIAN_BUTLER',
    status: 'ACTIVE',
    promotionType: 'EVIDENCE',
  },
  {
    label: '정지 사용자',
    socialId: 'seed-suspended',
    nickname: '테스트정지',
    role: 'BUTLER',
    status: 'SUSPENDED',
  },
  // 두 명 이상이 필요한 기능(SOS 요청·수락, 초대 코드, 알림, 동네 범위)을 시험하기 위한 추가 사용자예요.
  // 새 사용자는 맨 아래에 추가해요. 이미 만든 사용자는 건너뛰어서 기존 id는 바뀌지 않아요.
  {
    label: '집사2',
    socialId: 'seed-butler-2',
    nickname: '테스트집사2',
    role: 'BUTLER',
    status: 'ACTIVE',
  },
  {
    label: '집사3',
    socialId: 'seed-butler-3',
    nickname: '테스트집사3',
    role: 'BUTLER',
    status: 'ACTIVE',
  },
  {
    label: '수호집사2',
    socialId: 'seed-guardian-2',
    nickname: '테스트수호2',
    role: 'GUARDIAN_BUTLER',
    status: 'ACTIVE',
    promotionType: 'EVIDENCE',
  },
];

async function main(): Promise<void> {
  // 값은 출력하지 않고 어느 항목이 틀렸는지(메시지)만 알려요.
  const parsed = seedEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('시드를 시작하지 못했어요. 환경변수를 확인해 주세요.');
    for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join('.') || '(전체)'}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }
  const env = parsed.data;

  const db = postgres<Contract>({
    contract: contractFromJson<Contract>(contractJson),
    url: env.DATABASE_URL,
    extensions: [postgis],
  });

  try {
    // 해시는 트랜잭션 밖에서 미리 만들어요(느린 계산이 트랜잭션을 붙잡지 않게).
    const passwordHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, BCRYPT_ROUNDS);
    const now = new Date();

    // 전부 한 번에 성공하거나, 하나라도 실패하면 전부 되돌려요.
    const lines = await db.transaction(async (tx) => {
      const result: string[] = [];

      for (const seed of SEED_USERS) {
        const exists = await tx.orm.public.User.first({
          provider: SEED_PROVIDER,
          socialId: seed.socialId,
        });
        if (exists) {
          result.push(`${seed.label}: 이미 있어서 건너뜀 (id ${exists.id})`);
          continue;
        }

        const created = await tx.orm.public.User.create({
          provider: SEED_PROVIDER,
          socialId: seed.socialId,
          nickname: seed.nickname,
          role: seed.role,
          status: seed.status,
          // 수호집사: 승격 방식과 승격 시각
          ...(seed.promotionType ? { promotionType: seed.promotionType, promotedAt: now } : {}),
          // 정지 사용자: 정지 시각
          ...(seed.status === 'SUSPENDED' ? { suspendedAt: now } : {}),
        });
        result.push(`${seed.label}: 만들었어요 (id ${created.id})`);
      }

      const admin = await tx.orm.public.Admin.first({ email: env.SEED_ADMIN_EMAIL });
      if (admin) {
        // 이미 있으면 비밀번호를 바꾸지 않아요.
        result.push(`운영자: 이미 있어서 건너뜀 (id ${admin.id}, 비밀번호는 바꾸지 않아요)`);
      } else {
        const created = await tx.orm.public.Admin.create({
          email: env.SEED_ADMIN_EMAIL,
          passwordHash,
        });
        result.push(`운영자: 만들었어요 (id ${created.id})`);
      }

      return result;
    });

    for (const line of lines) {
      console.log(line);
    }
    console.log(
      '※ 집사 id가 1이 아니면 apps/server/src/common/guards/dev-user.ts의 DEV_USER.id를 맞춰 주세요.',
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  // 접속 정보(DATABASE_URL)가 섞이지 않도록 메시지만 남겨요.
  console.error('시드에 실패했어요. 전체가 되돌려졌어요.');
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
