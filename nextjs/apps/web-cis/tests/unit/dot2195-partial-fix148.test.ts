import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wardBedPageState } from '@/lib/ward-bed-page';

/**
 * dot-2195 partial-fix148 (verify188) — WardBedClient web-cis
 * fail-closed theo spec BFF thật: GET /api/quan-ly-giuong trả
 * `{ok:true, data:{areas,relations}, total:{areas:areas.length,
 * relations:relations.length}, found: areas.length>0 ||
 * relations.length>0}` (không phân trang), dòng object qua
 * PatiAreaSchema/WardDeptRelationSchema + stripCisSensitive;
 * upstream .NET HIS.BaseAPI OrgServiceController
 * GetsysPatiAreaList BusResult<List<SysWardVEntity>> /
 * GetsysWardDeptRelation BusResult<List<SysDepartmentWardRelationVO>>.
 * Trước: objectRows lọc lặng dòng rác (2 lần) + bỏ qua total.
 */
const AREAS = [
  { bqCode: 'K1', bqmc: 'Khu 1' },
  { bqCode: 'K2', bqmc: 'Khu 2' },
];
const RELS = [{ ks: 'KS01', ksmc: 'Khoa Noi', bq: 'K1' }];
const okPayload = (areas: unknown[] = AREAS, relations: unknown[] = RELS) => ({
  ok: true,
  data: { areas, relations },
  total: { areas: areas.length, relations: relations.length },
  found: areas.length > 0 || relations.length > 0,
  source: { endpoint: 'GetsysPatiAreaList+GetsysWardDeptRelation' },
});
const mutate = (patch: Record<string, unknown>) => ({ ...okPayload(), ...patch });

describe('dot-2195 WardBedClient wardBedPageState (partial-fix148)', () => {
  it('payload đúng spec giữ nguyên areas/relations', () => {
    expect(wardBedPageState(okPayload())).toEqual({ areas: AREAS, relations: RELS });
    expect(wardBedPageState(okPayload(AREAS, []))?.relations).toEqual([]);
    expect(wardBedPageState(okPayload([], RELS))?.areas).toEqual([]);
  });

  it('rỗng thật []/[]/0/0/found=false hợp lệ, không thành lỗi', () => {
    expect(wardBedPageState(okPayload([], []))).toEqual({ areas: [], relations: [] });
  });

  it('dòng rác không còn lọc lặng -> null (kể cả found khớp phần còn lại)', () => {
    for (const bad of [null, 5, 'x', [{ bqCode: 'K1' }], undefined, true]) {
      expect(wardBedPageState(okPayload([...AREAS, bad]))).toBeNull();
      expect(wardBedPageState(okPayload(AREAS, [...RELS, bad]))).toBeNull();
      expect(wardBedPageState(okPayload([bad], []))).toBeNull();
    }
    // found=false kèm [null] từng qua objectRows+foundFlagConsistent
    // (dot-1881) thành rỗng giả; nay lệch spec -> null.
    expect(
      wardBedPageState({
        ok: true,
        data: { areas: [null], relations: [] },
        total: { areas: 1, relations: 0 },
        found: false,
      }),
    ).toBeNull();
  });

  it('total từng phía lệch độ dài mảng -> null, không lùi/nâng', () => {
    expect(wardBedPageState(mutate({ total: { areas: 3, relations: 1 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: { areas: 1, relations: 1 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: { areas: 2, relations: 0 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: { areas: 2, relations: 2 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: { areas: '2', relations: 1 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: { areas: 2.5, relations: 1 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: { areas: -1, relations: 1 } }))).toBeNull();
    expect(wardBedPageState(mutate({ total: 3 }))).toBeNull();
    expect(wardBedPageState(mutate({ total: undefined }))).toBeNull();
    // total>0 mà mảng rỗng là rỗng giả, không phải rỗng thật.
    expect(
      wardBedPageState({
        ok: true,
        data: { areas: [], relations: [] },
        total: { areas: 2, relations: 0 },
        found: false,
      }),
    ).toBeNull();
  });

  it('found sai kiểu/mâu thuẫn/thiếu -> null', () => {
    for (const bad of [false, 'true', 1, undefined, null, {}]) {
      expect(wardBedPageState(mutate({ found: bad }))).toBeNull();
    }
    expect(wardBedPageState({ ...okPayload([], []), found: true })).toBeNull();
  });

  it('envelope/data sai shape -> null', () => {
    for (const bad of [null, undefined, 'x', [], { ok: false, error: 'lỗi' }]) {
      expect(wardBedPageState(bad)).toBeNull();
    }
    expect(wardBedPageState(mutate({ data: null }))).toBeNull();
    expect(wardBedPageState(mutate({ data: [] }))).toBeNull();
    expect(wardBedPageState(mutate({ data: { areas: AREAS } }))).toBeNull();
    expect(wardBedPageState(mutate({ data: { areas: {}, relations: RELS } }))).toBeNull();
  });

  it('source-lock: client dùng wardBedPageState, bỏ objectRows/foundFlagConsistent', () => {
    const s = readFileSync(
      join(process.cwd(), 'src/components/WardBedClient.tsx'),
      'utf8',
    );
    expect(s).toContain('wardBedPageState<PatiArea, WardDeptRelation>(json)');
    expect(s).not.toContain('objectRows<');
    expect(s).not.toContain('foundFlagConsistent');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/quan-ly-giuong/route.ts'),
      'utf8',
    );
    expect(route).toContain(
      'total: { areas: ownAreas.length, relations: relations.length }',
    );
    expect(route).toContain('found: ownAreas.length > 0 || relations.length > 0,');
  });
});
