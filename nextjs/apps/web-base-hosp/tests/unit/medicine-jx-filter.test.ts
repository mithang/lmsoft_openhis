import { describe, expect, it } from 'vitest';
import type { MedicineRow } from '@/components/MedicineSearch';
import {
  filterMedicines,
  filterMedicinesByJx,
  jxCodeOf,
  jxCounts,
  matchesMedicineKeyword,
} from '@/lib/medicine-jx-filter';

/**
 * Unit test dot-109 #118 — lọc danh mục thuốc theo mã dạng bào chế `jx`.
 * Fixture = 2 dòng THẬT đã probe ở dot-81 (Aspirin jx '3', Hong hoa jx '33')
 * + dòng tổng hợp phủ trường hợp biên (jx null/rỗng/khoảng trắng, trùng mã).
 * KHÔNG gọi mạng — chỉ test hàm thuần.
 */

const ASPIRIN: MedicineRow = {
  ypId: 822,
  ypCode: '00001904-1',
  ypmc: 'Aspirin Vien bao tan o ruot',
  py: 'asplcrp',
  jx: '3',
  ycmc: '沈阳奥吉娜药业有限公司',
};

const HONG_HOA: MedicineRow = {
  ypId: 0,
  ypCode: '01002022',
  ypmc: 'Hong hoa',
  py: '',
  jx: '33',
};

const ROWS: MedicineRow[] = [
  ASPIRIN,
  HONG_HOA,
  { ypId: 1, ypCode: '00000001', ypmc: 'Thuoc A', jx: '3' },
  { ypId: 2, ypCode: '00000002', ypmc: 'Thuoc B', jx: ' 3 ' },
  { ypId: 3, ypCode: '00000003', ypmc: 'Thuoc C', jx: null },
  { ypId: 4, ypCode: '00000004', ypmc: 'Thuoc D' },
  { ypId: 5, ypCode: '00000005', ypmc: 'Thuoc E', jx: '' },
  { ypId: 6, ypCode: '00000006', ypmc: 'Thuoc F', jx: '10' },
];

describe('jxCodeOf', () => {
  it("trả mã đã trim (' 3 ' → '3')", () => {
    expect(jxCodeOf(ROWS[3] as MedicineRow)).toBe('3');
  });
  it('null / undefined / rỗng → null', () => {
    expect(jxCodeOf(ROWS[4] as MedicineRow)).toBeNull();
    expect(jxCodeOf(ROWS[5] as MedicineRow)).toBeNull();
    expect(jxCodeOf(ROWS[6] as MedicineRow)).toBeNull();
  });
});

describe('jxCounts', () => {
  it('đếm đúng số thuốc/mã, bỏ dòng không có mã, sắp xếp số tăng dần', () => {
    expect(jxCounts(ROWS)).toEqual([
      { jx: '3', count: 3 },
      { jx: '10', count: 1 },
      { jx: '33', count: 1 },
    ]);
  });
  it('danh sách rỗng → []', () => {
    expect(jxCounts([])).toEqual([]);
  });
  it('chỉ có dòng không mã → []', () => {
    expect(jxCounts(ROWS.slice(4, 7))).toEqual([]);
  });
});

describe('filterMedicinesByJx', () => {
  it("jx '' → trả nguyên danh sách (không đổi hành vi mặc định)", () => {
    expect(filterMedicinesByJx(ROWS, '')).toBe(ROWS);
    expect(filterMedicinesByJx(ROWS, '   ')).toBe(ROWS);
  });
  it("jx '3' → 3 dòng (Aspirin + Thuoc A + Thuoc B đã trim)", () => {
    const out = filterMedicinesByJx(ROWS, '3');
    expect(out.map((r) => r.ypCode)).toEqual(['00001904-1', '00000001', '00000002']);
  });
  it("jx '33' → chỉ Hong hoa", () => {
    expect(filterMedicinesByJx(ROWS, '33')).toEqual([HONG_HOA]);
  });
  it('jx không có trong danh mục → []', () => {
    expect(filterMedicinesByJx(ROWS, '99')).toEqual([]);
  });
});

describe('matchesMedicineKeyword (ngữ nghĩa vendor)', () => {
  it('từ khóa rỗng → khớp mọi dòng', () => {
    expect(matchesMedicineKeyword(ASPIRIN, '')).toBe(true);
    expect(matchesMedicineKeyword(ASPIRIN, '   ')).toBe(true);
  });
  it('ypCode khớp đúng mã tuyệt đối', () => {
    expect(matchesMedicineKeyword(ASPIRIN, '00001904-1')).toBe(true);
    expect(matchesMedicineKeyword(ASPIRIN, '00001904')).toBe(false);
  });
  it('ypmc chứa từ khóa, không phân biệt hoa/thường', () => {
    expect(matchesMedicineKeyword(ASPIRIN, 'aspirin')).toBe(true);
    expect(matchesMedicineKeyword(ASPIRIN, 'Vien bao')).toBe(true);
    expect(matchesMedicineKeyword(HONG_HOA, 'Hong')).toBe(true);
    expect(matchesMedicineKeyword(HONG_HOA, 'hoa')).toBe(true);
  });
  it('không khớp mã vần py (vendor không khớp py)', () => {
    expect(matchesMedicineKeyword(ASPIRIN, 'asplcrp')).toBe(false);
  });
  it('không khớp khi tên và mã đều không chứa', () => {
    expect(matchesMedicineKeyword(HONG_HOA, 'Aspirin')).toBe(false);
  });
});

describe('filterMedicines (kết hợp jx + từ khóa)', () => {
  it("jx '3' + keyword 'Thuoc' → Thuoc A, Thuoc B (không lấy Aspirin)", () => {
    const out = filterMedicines(ROWS, { jx: '3', keyword: 'Thuoc' });
    expect(out.map((r) => r.ypCode)).toEqual(['00000001', '00000002']);
  });
  it('chỉ keyword, không jx → lọc trên toàn danh sách', () => {
    expect(filterMedicines(ROWS, { keyword: 'Hong' })).toEqual([HONG_HOA]);
  });
  it('không jx, không keyword → nguyên danh sách', () => {
    expect(filterMedicines(ROWS, {})).toBe(ROWS);
  });
});
