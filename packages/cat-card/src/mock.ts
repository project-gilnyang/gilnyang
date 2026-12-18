// ══════════════════════════════════════════════════════════════
// 👤 담당: B — CatCard 목업 데이터
// 📍 이 파일: packages/cat-card/src/mock.ts
// 🔨 상태: 서버 API가 붙기 전 C의 `④` · 어드민 `A6`가 화면을 만들 수 있게 먼저 배포한다(02 §6.10).
//   이미지 주소는 비워 두어 누끼 실패 화면(`#F3F4F5` + `🐱`)으로 보인다. 실제 주소는 API 연결 때 들어온다.
// ══════════════════════════════════════════════════════════════
import type { CatCardData } from './types';

const BASE: CatCardData = {
  id: 12,
  catalogNo: 12,
  name: '치즈',
  coatCode: 'CHEESE',
  attribute: 'SUN',
  earCut: 'YES',
  note: '경의선숲길 벤치 아래에서 자주 낮잠 자요. 사람을 무서워하지 않아요.',
  regionName: '마포구 연남동',
  isRare: false,
  isFieldVerified: true,
  cutoutImageUrl: '',
  artBgUrl: null,
  bodyBgUrl: null,
  authorNickname: '연남동집사',
  createdAt: '2026-11-22T15:30:00.000Z',
};

/** 속성 4종 + 레어 + 긴 이름 · 귀컷 확인 불가 · 탈퇴 작성자 */
export const CAT_CARD_MOCKS = {
  sun: BASE,
  forest: {
    ...BASE,
    id: 13,
    catalogNo: 13,
    name: '고등어',
    coatCode: 'MACKEREL',
    attribute: 'FOREST',
    earCut: 'NONE',
    isFieldVerified: false,
  },
  water: {
    ...BASE,
    id: 14,
    catalogNo: 14,
    name: '구름이',
    coatCode: 'COW',
    attribute: 'WATER',
    note: null,
  },
  moon: {
    ...BASE,
    id: 15,
    catalogNo: 15,
    name: '밤톨',
    coatCode: 'ALL_BLACK',
    attribute: 'MOON',
    earCut: 'UNKNOWN',
  },
  rare: { ...BASE, id: 16, catalogNo: 16, name: '노을이', isRare: true },
  longName: {
    ...BASE,
    id: 1001,
    catalogNo: 1001,
    name: '경의선숲길 치즈태비야미',
    regionName: '서대문구 북가좌제2동',
    isRare: true,
    earCut: 'UNKNOWN',
    note: '밤마다 경의선숲길 벤치 밑에서 꾹꾹이하며 기다려요🐾 츄르를 좋아하고 낯가림이 심해서 천천히 다가가야 해요😺 비 오는 날엔 편의점 처마 밑에 있어요☔ 네 번째 줄은 가려져야 해요',
    authorNickname: '아주긴닉네임을가진동네집사님입니다',
  },
  /** 탈퇴 작성자 · KST로 다음 해 1월 1일에 발급 (저작권 연도 2027) */
  withdrawn: {
    ...BASE,
    id: 17,
    catalogNo: 17,
    authorNickname: null,
    createdAt: '2026-12-31T15:00:00.000Z',
  },
} satisfies Record<string, CatCardData>;

export const CAT_CARD_MOCK: CatCardData = CAT_CARD_MOCKS.sun;
