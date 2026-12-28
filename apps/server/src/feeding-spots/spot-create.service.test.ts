// ══════════════════════════════════════════════════════════════
// 👤 담당: C — 단위 테스트
// 📍 이 파일: apps/server/src/feeding-spots/spot-create.service.test.ts
// 🔨 상태: 구현(2026-12-28)
// 🔗 협력 및 연결 — spot-create.service.ts, dto/post-feeding-spots.dto.ts (DB · 카카오는 가짜)
// 📚 근거 — 03 §3.4 · §6.5
// ══════════════════════════════════════════════════════════════
import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { RequestUser } from '../common/decorators/req-user.decorator.js';
import { createValidationPipe } from '../common/pipes/validation.pipe.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { KakaoLocalClient } from '../neighborhoods/kakao-local.client.js';
import type { NeighborhoodService } from '../neighborhoods/neighborhoods.service.js';
import { PostFeedingSpotsDto } from './dto/post-feeding-spots.dto.js';
import type { FeedingSpotsRepository } from './feeding-spots.repository.js';
import { SpotCreateService } from './spot-create.service.js';

const USER: RequestUser = { id: 7, role: 'GUARDIAN_BUTLER', status: 'ACTIVE' };
const key = (n: number, owner = USER.id) =>
  `private/spot/${owner}/0b6f1c1e-6a8e-4c11-9a43-4f7d0c1d2e3${n}.webp`;
const ADDRESS = {
  address_name: '서울 마포구 연남동 224-12',
  region_2depth_name: '마포구',
  region_3depth_name: '연남동',
};
const BODY = {
  alias: '놀이터 뒤',
  memo: '저녁에 와요',
  lat: 37.5612,
  lng: 126.9237,
  imageKeys: [key(1), key(2)],
};

function setup({ inRange = true, address = ADDRESS as typeof ADDRESS | null } = {}) {
  const tx = {};
  const transaction = vi.fn((run: (t: unknown) => Promise<unknown>) => run(tx));
  const repository = { create: vi.fn().mockResolvedValue(12), createImages: vi.fn() };
  const neighborhoods = { isWithinActivityRange: vi.fn().mockResolvedValue(inRange) };
  const kakao = { coordToAddress: vi.fn().mockResolvedValue(address) };
  const service = new SpotCreateService(
    { db: { transaction } } as unknown as PrismaService,
    repository as unknown as FeedingSpotsRepository,
    neighborhoods as unknown as NeighborhoodService,
    kakao as unknown as KakaoLocalClient,
  );
  return { service, repository, neighborhoods, kakao, transaction, tx };
}

describe('SpotCreateService.create', () => {
  it('서버가 만든 주소와 함께 밥자리와 사진을 같은 tx에 저장한다', async () => {
    const { service, repository, tx } = setup();

    await expect(service.create(USER, BODY)).resolves.toEqual({ id: 12 });

    expect(repository.create).toHaveBeenCalledWith(tx, {
      authorId: 7,
      alias: '놀이터 뒤',
      memo: '저녁에 와요',
      lat: 37.5612,
      lng: 126.9237,
      regionName: '마포구 연남동',
      address: '서울 마포구 연남동 224-12',
    });
    expect(repository.createImages).toHaveBeenCalledWith(tx, 12, BODY.imageKeys);
  });

  it.each([undefined, null, ''])('메모가 %s이면 null로 저장한다', async (memo) => {
    const { service, repository } = setup();

    await service.create(USER, { ...BODY, memo });

    expect(repository.create.mock.calls[0]![1]).toMatchObject({ memo: null });
  });

  it('남의 사진 키가 섞이면 400이고 아무것도 조회하지 않는다', async () => {
    const { service, neighborhoods, kakao, transaction } = setup();

    await expect(service.create(USER, { ...BODY, imageKeys: [key(1), key(2, 8)] })).rejects.toThrow(
      BadRequestException,
    );
    expect(neighborhoods.isWithinActivityRange).not.toHaveBeenCalled();
    expect(kakao.coordToAddress).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it('3km 밖이면 SPOT_OUT_OF_RANGE이고 카카오를 부르지 않는다', async () => {
    const { service, kakao, transaction } = setup({ inRange: false });

    await expect(service.create(USER, BODY)).rejects.toMatchObject({
      response: { code: 'SPOT_OUT_OF_RANGE' },
    });
    expect(kakao.coordToAddress).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['주소 없음', null],
    ['구 · 동이 빈 값', { ...ADDRESS, region_2depth_name: '', region_3depth_name: '' }],
  ])('%s: SPOT_ADDRESS_NOT_FOUND이고 저장하지 않는다', async (_name, address) => {
    const { service, transaction } = setup({ address });

    await expect(service.create(USER, BODY)).rejects.toMatchObject({
      response: { code: 'SPOT_ADDRESS_NOT_FOUND', message: '위치를 다시 선택해 주세요' },
    });
    expect(transaction).not.toHaveBeenCalled();
  });

  it('카카오 장애면 503이고 저장하지 않는다', async () => {
    const { service, kakao, transaction } = setup();
    kakao.coordToAddress.mockRejectedValue(new ServiceUnavailableException());

    await expect(service.create(USER, BODY)).rejects.toThrow(ServiceUnavailableException);
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe('PostFeedingSpotsDto', () => {
  const validate = (body: unknown) =>
    createValidationPipe().transform(body, { type: 'body', metatype: PostFeedingSpotsDto });

  it('앞뒤 공백을 지우고, 이모지는 1자로 센다', async () => {
    await expect(
      validate({ ...BODY, alias: `  ${'🐈‍⬛'.repeat(20)}  `, memo: '🐈‍⬛'.repeat(200) }),
    ).resolves.toMatchObject({ alias: '🐈‍⬛'.repeat(20) });
  });

  it('메모는 없어도 된다', async () => {
    const body = { ...BODY, memo: undefined };
    await expect(validate(body)).resolves.toBeDefined();
  });

  it.each([
    ['별칭 공백만', { ...BODY, alias: '   ' }],
    ['별칭 21자', { ...BODY, alias: '가'.repeat(21) }],
    ['메모 201자', { ...BODY, memo: '가'.repeat(201) }],
    ['사진 0장', { ...BODY, imageKeys: [] }],
    ['사진 4장', { ...BODY, imageKeys: [1, 2, 3, 4].map((n) => key(n)) }],
    ['같은 사진 두 번', { ...BODY, imageKeys: [key(1), key(1)] }],
    ['증빙 사진 키', { ...BODY, imageKeys: [key(1).replace('spot', 'evidence')] }],
    ['위도 범위 밖', { ...BODY, lat: 91 }],
    ['좌표가 문자열', { ...BODY, lng: '126.9' }],
    ['주소를 직접 보냄', { ...BODY, address: '아무 주소' }],
  ])('%s은 거절한다', async (_name, body) => {
    await expect(validate(body)).rejects.toThrow(BadRequestException);
  });
});
