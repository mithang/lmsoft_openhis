import { describe, expect, it } from 'vitest';
import {
  filterDiagnoseByKeyword,
  getCachedHisDiagnose,
  HisDiagnoseSchema,
  paginateDiagnose,
  type HisDiagnose,
} from '@/lib/manage-api';

/**
 * Unit dot-119 #131 — danh mục chẩn đoán (HisDiagnoseQuery 8016).
 * Fixture = dòng THẬT probe-gate dot-119 (37781 dòng; 3 dòng đầu ZYXH20/
 * ZYXJ10/ZYXJ20, ZDDM_ICD10 = ZDDM cả 37781). KHÔNG gọi mạng.
 */
const ROWS: HisDiagnose[] = [
  { ZDDM: 'ZYXH20', ZDMC: '血虚寒凝证', ZDDM_ICD10: 'ZYXH20' },
  { ZDDM: 'ZYXJ10', ZDMC: '瘀阻胃络证', ZDDM_ICD10: 'ZYXJ10' },
  { ZDDM: 'ZYXJ20', ZDMC: '血虚络损证', ZDDM_ICD10: 'ZYXJ20' },
  { ZDDM: 'A00.000', ZDMC: '霍乱', ZDDM_ICD10: 'A00.000' },
  { ZDDM: null, ZDMC: null, ZDDM_ICD10: null },
];

describe('HisDiagnoseSchema', () => {
  it('parse dòng thật probe + giữ field lạ (passthrough)', () => {
    const parsed = HisDiagnoseSchema.parse({ ...ROWS[0], extra: 1 });
    expect(parsed.ZDDM).toBe('ZYXH20');
    expect(parsed.ZDMC).toBe('血虚寒凝证');
  });
  it('chấp nhận null/missing', () => {
    expect(HisDiagnoseSchema.parse({}).ZDDM).toBeUndefined();
    expect(HisDiagnoseSchema.parse(ROWS[4]).ZDMC).toBeNull();
  });
});

describe('filterDiagnoseByKeyword', () => {
  it('keyword rỗng/trắng trả đủ', () => {
    expect(filterDiagnoseByKeyword(ROWS, '')).toHaveLength(5);
    expect(filterDiagnoseByKeyword(ROWS, '  ')).toHaveLength(5);
  });
  it('lọc theo mã, không phân biệt hoa/thường', () => {
    expect(filterDiagnoseByKeyword(ROWS, 'zyxj').map((r) => r.ZDDM)).toEqual(['ZYXJ10', 'ZYXJ20']);
    expect(filterDiagnoseByKeyword(ROWS, 'A00')).toHaveLength(1);
  });
  it('lọc theo tên tiếng Trung nguyên văn', () => {
    expect(filterDiagnoseByKeyword(ROWS, '血虚')).toHaveLength(2);
  });
  it('không khớp → rỗng, dòng null không crash', () => {
    expect(filterDiagnoseByKeyword(ROWS, 'khong-ton-tai-xyz')).toHaveLength(0);
  });
});

describe('paginateDiagnose', () => {
  it('trang 1/2 khác nhau, total đúng', () => {
    const p1 = paginateDiagnose(ROWS, 1, 2);
    const p2 = paginateDiagnose(ROWS, 2, 2);
    expect(p1).toMatchObject({ total: 5, count: 2 });
    expect(p1.data.map((r) => r.ZDDM)).toEqual(['ZYXH20', 'ZYXJ10']);
    expect(p2.data.map((r) => r.ZDDM)).toEqual(['ZYXJ20', 'A00.000']);
  });
  it('trang vượt cuối → data rỗng, total giữ nguyên', () => {
    expect(paginateDiagnose(ROWS, 99, 15)).toMatchObject({ total: 5, count: 0, data: [] });
  });
});

describe('getCachedHisDiagnose', () => {
  it('cache 60s theo OrganizeId: loader chỉ gọi 1 lần', async () => {
    let calls = 0;
    const loader = async () => {
      calls += 1;
      return ROWS;
    };
    const org = `dot119-test-${Date.now()}`;
    await getCachedHisDiagnose(org, loader);
    const second = await getCachedHisDiagnose(org, loader);
    expect(calls).toBe(1);
    expect(second).toHaveLength(5);
  });
});
