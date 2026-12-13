import { describe, expect, it } from 'vitest';
import {
  PatiAreaSchema,
  WardDeptRelationSchema,
  filterRelationsByArea,
  filterRelationsByKeyword,
  groupRelationsByArea,
  orphanRelations,
} from '@/lib/ward-bed';

/**
 * dot-117 (#130) — unit test khu bệnh/quan hệ khoa–khu CIS.
 * Fixture là dòng THẬT từ probe sống 2026-12-14
 * (hidden_files/dot-117-probe/probe.json, app-token His.NextJS →
 * HIS.BaseAPI): GetsysPatiAreaList 3 khu, GetsysWardDeptRelation 4 dòng.
 */

const AREAS = [
  { bqId: 1, bqCode: '00000012', bqmc: 'Khu 1 Khoa Noi', organizeId: 'org-demo', py: 'NKyiBQ', zt: '1' },
  { bqId: 2, bqCode: '00000014', bqmc: 'Khu 1 Khoa Ngoai', organizeId: 'org-demo', py: 'WKyiBQ', zt: '1' },
  { bqId: 3, bqCode: '00000015', bqmc: 'Khu 1 Khoa Y hoc co truyen', organizeId: 'org-demo', py: 'ZYKyiBQ', zt: '1' },
];

const RELATIONS = [
  { ks: 'KS09', ksmc: 'Khoa Noi tru tong hop', kspy: null, bq: '00000012', bqmc: 'Khu 1 Khoa Noi', bqpy: null },
  { ks: 'KS01', ksmc: 'Khoa Noi', kspy: null, bq: '00000012', bqmc: 'Khu 1 Khoa Noi', bqpy: null },
  { ks: 'KS03', ksmc: 'Khoa Ngoai', kspy: null, bq: '00000014', bqmc: 'Khu 1 Khoa Ngoai', bqpy: null },
  { ks: 'KS07', ksmc: 'Khoa Y hoc co truyen', kspy: null, bq: '00000015', bqmc: 'Khu 1 Khoa Y hoc co truyen', bqpy: null },
];

describe('dot-117 ward-bed — schema parse đúng dòng probe thật', () => {
  it('PatiAreaSchema parse 3 khu thật', () => {
    expect(AREAS.map((r) => PatiAreaSchema.parse(r).bqCode)).toEqual([
      '00000012',
      '00000014',
      '00000015',
    ]);
  });

  it('WardDeptRelationSchema parse 4 quan hệ thật, kspy/bqpy null OK', () => {
    const parsed = RELATIONS.map((r) => WardDeptRelationSchema.parse(r));
    expect(parsed.map((r) => r.ks)).toEqual(['KS09', 'KS01', 'KS03', 'KS07']);
    expect(parsed[0]?.kspy).toBeNull();
  });

  it('schema lỏng: zt số + field lạ passthrough không vỡ', () => {
    const parsed = PatiAreaSchema.parse({ ...AREAS[0], zt: 1, cotLa: 'x' });
    expect(parsed.zt).toBe(1);
    expect((parsed as Record<string, unknown>)['cotLa']).toBe('x');
  });
});

describe('dot-117 ward-bed — nhóm/lọc', () => {
  it('groupRelationsByArea: khu Nội 2 khoa, Ngoại 1, YHCT 1', () => {
    const grouped = groupRelationsByArea(AREAS, RELATIONS);
    expect(grouped.map((g) => g.relations.length)).toEqual([2, 1, 1]);
    expect(grouped[0]?.relations.map((r) => r.ks)).toEqual(['KS09', 'KS01']);
  });

  it('orphanRelations: rỗng với dữ liệu thật; bắt mã khu lạ', () => {
    expect(orphanRelations(AREAS, RELATIONS)).toEqual([]);
    const stray = { ks: 'KS99', ksmc: 'Khoa la', bq: '99999999', bqmc: 'Khu la' };
    expect(orphanRelations(AREAS, [...RELATIONS, stray])).toEqual([stray]);
  });

  it('filterRelationsByArea: null = tất cả, mã khu lọc đúng', () => {
    expect(filterRelationsByArea(RELATIONS, null)).toHaveLength(4);
    expect(filterRelationsByArea(RELATIONS, '00000012').map((r) => r.ks)).toEqual(['KS09', 'KS01']);
    expect(filterRelationsByArea(RELATIONS, 'khong-co')).toEqual([]);
  });

  it('filterRelationsByKeyword: mã/tên khoa/khu, không phân biệt hoa thường', () => {
    expect(filterRelationsByKeyword(RELATIONS, 'ks03').map((r) => r.ks)).toEqual(['KS03']);
    expect(filterRelationsByKeyword(RELATIONS, 'y hoc').map((r) => r.ks)).toEqual(['KS07']);
    expect(filterRelationsByKeyword(RELATIONS, '  ')).toHaveLength(4);
    expect(filterRelationsByKeyword(RELATIONS, 'khong-ton-tai')).toEqual([]);
  });
});
