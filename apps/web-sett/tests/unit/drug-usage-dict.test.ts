import { describe, expect, it } from 'vitest';
import {
  dedupeFormulationsByJxCode,
  filterDrugUsage,
  filterJoinedFormulations,
  joinFormulationUsage,
  paginate,
  reverseFormulations,
  splitYfCodes,
  usagesForFormulation,
  yplxLabel,
} from '@/lib/drug-usage-dict';
import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';

/**
 * Fixture = dòng THẬT đã probe live BaseAPI 7001 ngày 2026-12-12
 * (GetMediUsageList 43 dòng, GetDrugFormulationUsageList 36 dòng).
 * - "Sac truoc" yfCode 00001, py XJ, yplx "2" (đông y)
 * - "Uong" yfCode 1, py KF, yplx "1" (tây y)
 * - jxCode "1": chuỗi 27 mã tây y; jxCode "33": 13 mã đông y
 *   ("00001,00002,00003,00004,00005,00006,00007,603,604,00000011,620,700,701").
 */
function usageRow(yfCode: string, yfmc: string, py: string, yplx: string): DrugUsage {
  return { yfId: `id-${yfCode}`, yfCode, yfmc, py, px: 1, yplx, zt: '1' };
}

const REAL_USAGES: DrugUsage[] = [
  usageRow('00001', 'Sac truoc', 'XJ', '2'),
  usageRow('00002', 'Cho vao sau', 'HX', '2'),
  usageRow('00003', 'Goi sac', 'BJ', '2'),
  usageRow('1', 'Uong', 'KF', '1'),
  usageRow('2', 'Dung thuoc truc trang', 'ZCYY', '1'),
  usageRow('5', 'Dung thuoc hit', 'XRYY', '1'),
  usageRow('603', 'Dap ngoai', 'XMQYY', '2'),
  usageRow('604', 'May sac thuoc', 'FQYY', '2'),
];

const REAL_FORMS: DrugFormulationUsage[] = [
  { jxCode: '1', yfCode: '5,1,2', zt: '1' },
  { jxCode: '33', yfCode: '00001,00002,00003,603,604', zt: '1' },
  { jxCode: '99', yfCode: '1,NOPE', zt: '1' },
  // Trộn loại như dữ liệu thật: danh sách tây 27 mã vẫn chứa 1 mã đông y "604".
  { jxCode: '77', yfCode: '1,2,604', zt: '1' },
];

describe('drug-usage-dict.ts — từ điển cách dùng thuốc (tính năng #8)', () => {
  it('yplxLabel: 1 tây, 2 đông, còn lại chưa rõ', () => {
    expect(yplxLabel('1')).toBe('Thuốc tây');
    expect(yplxLabel('2')).toBe('Thuốc đông y');
    expect(yplxLabel(null)).toBe('Chưa rõ loại');
    expect(yplxLabel('9')).toBe('Chưa rõ loại');
  });

  it('splitYfCodes tách chuỗi nhiều mã, bỏ khoảng trắng/phần tử rỗng', () => {
    expect(splitYfCodes('5,402,601')).toEqual(['5', '402', '601']);
    expect(splitYfCodes(' 1 , 2 ,,')).toEqual(['1', '2']);
    expect(splitYfCodes(null)).toEqual([]);
    expect(splitYfCodes('')).toEqual([]);
  });

  it('filterDrugUsage: chuỗi con không phân biệt hoa/thường trên yfmc/yfCode/py', () => {
    expect(filterDrugUsage(REAL_USAGES, 'sac truoc', '').map((r) => r.yfCode)).toEqual(['00001']);
    expect(filterDrugUsage(REAL_USAGES, 'SAC TRUOC', '').map((r) => r.yfCode)).toEqual(['00001']);
    expect(filterDrugUsage(REAL_USAGES, 'xj', '').map((r) => r.yfCode)).toEqual(['00001']);
    expect(filterDrugUsage(REAL_USAGES, '00002', '').map((r) => r.yfCode)).toEqual(['00002']);
    expect(filterDrugUsage(REAL_USAGES, 'khong-co', '')).toHaveLength(0);
    expect(filterDrugUsage(REAL_USAGES, '  ', '')).toHaveLength(REAL_USAGES.length);
  });

  it('filterDrugUsage: lọc yplx 1 tây / 2 đông (BFF tự lọc vì service gốc bỏ qua yplx khi không kèm code)', () => {
    expect(filterDrugUsage(REAL_USAGES, '', '1').map((r) => r.yfCode)).toEqual(['1', '2', '5']);
    expect(filterDrugUsage(REAL_USAGES, '', '2').map((r) => r.yfCode)).toEqual(['00001', '00002', '00003', '603', '604']);
    // Kết hợp q + yplx: "sac" trong đông y có 3 dòng (Sac truoc, Goi sac, May sac thuoc).
    expect(filterDrugUsage(REAL_USAGES, 'sac', '2').map((r) => r.yfCode)).toEqual(['00001', '00003', '604']);
    expect(filterDrugUsage(REAL_USAGES, 'sac', '1')).toHaveLength(0);
  });

  it('joinFormulationUsage: tách chuỗi yfCode rồi map từng mã sang yfmc đúng thứ tự', () => {
    const joined = joinFormulationUsage(REAL_FORMS, REAL_USAGES);
    const jx1 = joined.find((r) => r.jxCode === '1')!;
    expect(jx1.yfCodes).toEqual(['5', '1', '2']);
    expect(jx1.yfNames).toEqual(['Dung thuoc hit', 'Uong', 'Dung thuoc truc trang']);
    expect(jx1.usageCount).toBe(3);
    const jx33 = joined.find((r) => r.jxCode === '33')!;
    expect(jx33.yfNames).toEqual(['Sac truoc', 'Cho vao sau', 'Goi sac', 'Dap ngoai', 'May sac thuoc']);
    expect(jx33.yplxValues).toEqual(['2']);
    expect(jx1.yplxValues).toEqual(['1']);
  });

  it('joinFormulationUsage: mã không khớp usage nào -> yfmc null, giữ nguyên mã để hiển thị', () => {
    const joined = joinFormulationUsage(REAL_FORMS, REAL_USAGES);
    const jx99 = joined.find((r) => r.jxCode === '99')!;
    expect(jx99.yfCodes).toEqual(['1', 'NOPE']);
    expect(jx99.yfNames).toEqual(['Uong', null]);
  });

  it('joinFormulationUsage: loại chủ đạo = yplx xuất hiện nhiều nhất (dữ liệu gốc trộn loại)', () => {
    const joined = joinFormulationUsage(REAL_FORMS, REAL_USAGES);
    const jx1 = joined.find((r) => r.jxCode === '1')!;
    expect(jx1.yplxDominant).toBe('1');
    const jx33 = joined.find((r) => r.jxCode === '33')!;
    expect(jx33.yplxDominant).toBe('2');
    // jx 77: 2 mã tây + 1 mã đông (604) -> chủ đạo vẫn tây, nhưng yplxValues có cả 2.
    const jx77 = joined.find((r) => r.jxCode === '77')!;
    expect(jx77.yplxValues).toEqual(['1', '2']);
    expect(jx77.yplxDominant).toBe('1');
  });

  it('filterJoinedFormulations: q khớp tên đã join / mã jx / mã yfCode; yplx lọc theo loại chủ đạo', () => {
    const joined = joinFormulationUsage(REAL_FORMS, REAL_USAGES);
    expect(filterJoinedFormulations(joined, 'sac truoc', '').map((r) => r.jxCode)).toEqual(['33']);
    expect(filterJoinedFormulations(joined, '33', '').map((r) => r.jxCode)).toEqual(['33']);
    expect(filterJoinedFormulations(joined, '00001', '').map((r) => r.jxCode)).toEqual(['33']);
    expect(filterJoinedFormulations(joined, '', '2').map((r) => r.jxCode)).toEqual(['33']);
    expect(filterJoinedFormulations(joined, '', '1').map((r) => r.jxCode)).toEqual(['1', '99', '77']);
    expect(filterJoinedFormulations(joined, 'khong-co', '')).toHaveLength(0);
  });

  it('paginate: trang giữa cắt đúng, trang vượt clamp về trang cuối', () => {
    const rows = [1, 2, 3, 4, 5];
    expect(paginate(rows, 2, 2)).toEqual({ pageRows: [3, 4], total: 5, page: 2, totalPages: 3 });
    expect(paginate(rows, 99, 2)).toEqual({ pageRows: [5], total: 5, page: 3, totalPages: 3 });
    expect(paginate([], 1, 10)).toEqual({ pageRows: [], total: 0, page: 1, totalPages: 1 });
  });
});

describe('drug-usage-dict.ts — tra cứu ngược #31 (jxCode -> cách dùng đi kèm)', () => {
  const joined = joinFormulationUsage(REAL_FORMS, REAL_USAGES);

  it('joinFormulationUsage ghi kèm yplx từng cách dùng (yfYplx song song yfNames)', () => {
    const jx33 = joined.find((r) => r.jxCode === '33')!;
    expect(jx33.yfYplx).toEqual(['2', '2', '2', '2', '2']);
    const jx77 = joined.find((r) => r.jxCode === '77')!;
    expect(jx77.yfYplx).toEqual(['1', '1', '2']);
    const jx99 = joined.find((r) => r.jxCode === '99')!;
    expect(jx99.yfYplx).toEqual(['1', null]);
  });

  it('usagesForFormulation: jxCode 33 -> đủ 5 cách dùng đông y, đúng thứ tự chuỗi gốc', () => {
    const jx33 = joined.find((r) => r.jxCode === '33')!;
    expect(usagesForFormulation(jx33, '').map((u) => u.yfCode)).toEqual([
      '00001',
      '00002',
      '00003',
      '603',
      '604',
    ]);
    expect(usagesForFormulation(jx33, '').map((u) => u.yfmc)).toEqual([
      'Sac truoc',
      'Cho vao sau',
      'Goi sac',
      'Dap ngoai',
      'May sac thuoc',
    ]);
  });

  it('usagesForFormulation: mã không khớp -> yfmc null, vẫn giữ mã để hiển thị', () => {
    const jx99 = joined.find((r) => r.jxCode === '99')!;
    expect(usagesForFormulation(jx99, '')).toEqual([
      { yfCode: '1', yfmc: 'Uong', yplx: '1' },
      { yfCode: 'NOPE', yfmc: null, yplx: null },
    ]);
  });

  it('usagesForFormulation: lọc theo loại của TỪNG cách dùng (dạng trộn loại vẫn tách được)', () => {
    // jx 77: 2 tây + 1 đông (604 May sac thuoc) — lọc đông y chỉ còn 604.
    const jx77 = joined.find((r) => r.jxCode === '77')!;
    expect(usagesForFormulation(jx77, '2').map((u) => u.yfCode)).toEqual(['604']);
    expect(usagesForFormulation(jx77, '1').map((u) => u.yfCode)).toEqual(['1', '2']);
    expect(usagesForFormulation(jx77, '').map((u) => u.yfCode)).toEqual(['1', '2', '604']);
  });

  it('reverseFormulations: danh sách dạng bào chế lọc theo loại CHỦ ĐẠO như #8', () => {
    expect(reverseFormulations(joined, '2').map((r) => r.jxCode)).toEqual(['33']);
    expect(reverseFormulations(joined, '1').map((r) => r.jxCode)).toEqual(['1', '99', '77']);
    expect(reverseFormulations(joined, '').map((r) => r.jxCode)).toEqual(['1', '33', '99', '77']);
  });

  it('dedupeFormulationsByJxCode: jxCode 34 lặp 2 lần y hệt nhau -> chỉ giữ 1 (tránh key React trùng gây option stale)', () => {
    // Fixture mô phỏng dữ liệu thật: GetDrugFormulationUsageList trả jxCode
    // "34" 2 lần với cùng chuỗi 27 mã (probe live 2026-12-12).
    const dup = joinFormulationUsage(
      [
        { jxCode: '1', yfCode: '5,1,2', zt: '1' },
        { jxCode: '34', yfCode: '5,1,2', zt: '1' },
        { jxCode: '33', yfCode: '00001,00002', zt: '1' },
        { jxCode: '34', yfCode: '5,1,2', zt: '1' },
      ],
      REAL_USAGES,
    );
    expect(dup.map((r) => r.jxCode)).toEqual(['1', '34', '33', '34']);
    const deduped = dedupeFormulationsByJxCode(dup);
    expect(deduped.map((r) => r.jxCode)).toEqual(['1', '34', '33']);
    // Giữ dòng đầu, giữ nguyên thứ tự; không đổi dữ liệu của các dòng còn lại.
    expect(deduped.find((r) => r.jxCode === '34')!.yfCode).toBe('5,1,2');
    expect(dedupeFormulationsByJxCode([])).toEqual([]);
  });
});
