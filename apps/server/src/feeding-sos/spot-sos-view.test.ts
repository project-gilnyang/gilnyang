// ══════════════════════════════════════════════════════════════
// 👤 담당: D — decideSpotSosView 단위 테스트
// 📍 이 파일: apps/server/src/feeding-sos/spot-sos-view.test.ts
// 🔨 상태: 9가지 view + 우선순위 경우 테스트 (2026-12-17) — 정책 04 §6.12 기준.
// ══════════════════════════════════════════════════════════════
//
// 순수 함수라 가짜(vi.fn)도, 시간 고정도 필요 없어요. 값을 넣고 결과만 봐요.

import { describe, expect, it } from 'vitest';

import { decideSpotSosView, type SosForView, type SpotForSosView } from './spot-sos-view.js';

const OWNER_ID = 1;
const ME = 2; // 이웃(보는 사람)
const OTHER = 3; // 다른 이웃

const spot: SpotForSosView = { authorId: OWNER_ID, isHiddenByAdmin: false };
const hiddenSpot: SpotForSosView = { authorId: OWNER_ID, isHiddenByAdmin: true };

/** 필요한 칸만 바꿔 SOS를 만들어요. */
function sos(overrides: Partial<SosForView> = {}): SosForView {
  return {
    id: 100,
    status: 'OPEN',
    targetDate: '2026-12-17',
    timeSlot: 'MORNING',
    acceptedByUserId: null,
    ...overrides,
  };
}

const open = sos();
const acceptedByMe = sos({ id: 101, status: 'ACCEPTED', acceptedByUserId: ME });
const acceptedByOther = sos({ id: 102, status: 'ACCEPTED', acceptedByUserId: OTHER });
const completedByMe = sos({ id: 103, status: 'COMPLETED', acceptedByUserId: ME });
const completedByOther = sos({ id: 104, status: 'COMPLETED', acceptedByUserId: OTHER });

describe('decideSpotSosView — 작성자', () => {
  it('숨김 밥자리면 OWNER_HIDDEN, sos는 null', () => {
    expect(decideSpotSosView(OWNER_ID, hiddenSpot, null, [])).toEqual({
      view: 'OWNER_HIDDEN',
      sos: null,
    });
  });

  it('숨김이면 활성 SOS가 남아 있어도 OWNER_HIDDEN, sos는 null', () => {
    expect(decideSpotSosView(OWNER_ID, hiddenSpot, open, [])).toEqual({
      view: 'OWNER_HIDDEN',
      sos: null,
    });
  });

  it('활성 SOS가 없으면 OWNER_NO_SOS', () => {
    expect(decideSpotSosView(OWNER_ID, spot, null, [])).toEqual({
      view: 'OWNER_NO_SOS',
      sos: null,
    });
  });

  it('오늘 완료된 SOS만 있어도 작성자는 OWNER_NO_SOS (새 SOS를 만들 수 있음)', () => {
    expect(decideSpotSosView(OWNER_ID, spot, null, [completedByOther]).view).toBe('OWNER_NO_SOS');
  });

  it('활성 SOS가 OPEN이면 OWNER_OPEN', () => {
    expect(decideSpotSosView(OWNER_ID, spot, open, []).view).toBe('OWNER_OPEN');
  });

  it('활성 SOS가 ACCEPTED면 OWNER_ACCEPTED', () => {
    expect(decideSpotSosView(OWNER_ID, spot, acceptedByOther, []).view).toBe('OWNER_ACCEPTED');
  });
});

describe('decideSpotSosView — 이웃', () => {
  it('활성 SOS가 OPEN이면 NEIGHBOR_OPEN', () => {
    expect(decideSpotSosView(ME, spot, open, []).view).toBe('NEIGHBOR_OPEN');
  });

  it('내가 수락한 ACCEPTED면 NEIGHBOR_MINE_ACCEPTED', () => {
    expect(decideSpotSosView(ME, spot, acceptedByMe, []).view).toBe('NEIGHBOR_MINE_ACCEPTED');
  });

  it('남이 수락한 ACCEPTED면 NEIGHBOR_OTHER', () => {
    expect(decideSpotSosView(ME, spot, acceptedByOther, []).view).toBe('NEIGHBOR_OTHER');
  });

  it('오늘 내가 완료했으면 NEIGHBOR_MINE_COMPLETED', () => {
    expect(decideSpotSosView(ME, spot, null, [completedByMe])).toEqual({
      view: 'NEIGHBOR_MINE_COMPLETED',
      sos: { id: 103, status: 'COMPLETED', targetDate: '2026-12-17', timeSlot: 'MORNING' },
    });
  });

  it('오늘 남이 완료했으면 NEIGHBOR_OTHER', () => {
    expect(decideSpotSosView(ME, spot, null, [completedByOther])).toEqual({
      view: 'NEIGHBOR_OTHER',
      sos: { id: 104, status: 'COMPLETED', targetDate: '2026-12-17', timeSlot: 'MORNING' },
    });
  });

  it('활성 SOS도 오늘 완료도 없으면 NEIGHBOR_NO_SOS, sos는 null', () => {
    expect(decideSpotSosView(ME, spot, null, [])).toEqual({
      view: 'NEIGHBOR_NO_SOS',
      sos: null,
    });
  });
});

describe('decideSpotSosView — 우선순위', () => {
  it('오늘 내가 완료했어도 새 활성 SOS가 OPEN이면 NEIGHBOR_OPEN (⑳-2와 같이 활성 먼저)', () => {
    expect(decideSpotSosView(ME, spot, open, [completedByMe])).toEqual({
      view: 'NEIGHBOR_OPEN',
      sos: { id: 100, status: 'OPEN', targetDate: '2026-12-17', timeSlot: 'MORNING' },
    });
  });

  it('오늘 내가 완료했어도 새 SOS를 남이 수락했으면 NEIGHBOR_OTHER', () => {
    expect(decideSpotSosView(ME, spot, acceptedByOther, [completedByMe]).view).toBe(
      'NEIGHBOR_OTHER',
    );
  });

  it('오늘 완료가 여러 건이면 내 것을 먼저 골라요 (순서와 상관없이)', () => {
    const result = decideSpotSosView(ME, spot, null, [completedByOther, completedByMe]);

    expect(result.view).toBe('NEIGHBOR_MINE_COMPLETED');
    expect(result.sos?.id).toBe(103);
  });
});

describe('decideSpotSosView — 응답 모양', () => {
  it('sos에는 id·status·targetDate·timeSlot 4칸만 담아요 (수락자 id는 내보내지 않음)', () => {
    const result = decideSpotSosView(ME, spot, acceptedByMe, []);

    expect(result.sos).toEqual({
      id: 101,
      status: 'ACCEPTED',
      targetDate: '2026-12-17',
      timeSlot: 'MORNING',
    });
    expect(result.sos).not.toHaveProperty('acceptedByUserId');
  });
});
