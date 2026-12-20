import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { filterDrugUsage, parseYplxFilter } from '@/lib/drug-usage-dict';
import { addRecentLookup, isRecentLookup, parseRecentLookups } from '@/lib/recent-lookups';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * dot-1895 Sett residual (stacked dot-1888 16a5ac5c9, base V2.2
 * 544f734ca). FIX-FORWARD BAT BUOC verify dot-1878 CONDITIONAL
 * (dot-1878-verify-report.md muc 3, phuong an a): dashboard ?yplx=
 * tuyen bo loc tay y nhung getMediUsageList(undefined, yplx) —
 * backend SysMedicineService.DrugUsageDic chi ap yplx khi co code,
 * thieu code tra tat ca zt=1 — va filtered cu chi loc q, nen ke ca
 * ?yplx=1 dung chuan van hien tat ca loai. Nay filtered loc local
 * that qua filterDrugUsage(drugs, q, yplxFilter) nhu BFF drug-usage
 * (dot-9 da ghi BFF phai tu loc); the tong drugs.length giu tong
 * tham chieu, bang/phan trang theo filtered. Verify dot-1888 report
 * chua co luc commit nen khong fix-forward nao khac de ap.
 * Gop residual recent-lookups.ts field/ywlx trim (verify-1878 muc 4
 * ung vien vong sau): code/name/at da trim tu dot-1590 nhung
 * field/ywlx so tho nen entry localStorage sua tay " kh "/" 1 " bi
 * loai ca entry hoac mat truong/loai khi add. Gia tri la van loai.
 * Khong dung svcOrganizeId, money/BHYT, select-*, formatCellValue,
 * hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const at = '2026-12-20T01:00:00.000Z';

describe('dot-1895 fix-forward verify-1878: dashboard loc yplx local that', () => {
  const rows = [
    { yfCode: '5', yfmc: 'Uong', py: 'U', yplx: '1' },
    { yfCode: '6', yfmc: 'Uong sau an', py: 'USA', yplx: ' 1 ' },
    { yfCode: '9', yfmc: 'Sac', py: 'S', yplx: '2' },
    { yfCode: '10', yfmc: 'Sac dac', py: 'SD', yplx: 2 },
  ] as unknown as DrugUsage[];

  it('?yplx=1 / ?yplx=%201%20 chi con tay y, ?yplx=2 chi dong y, rong/la tat ca', () => {
    // Mo phong dung duong dashboard: parseYplxFilter(sp.yplx) roi
    // filterDrugUsage(drugs, q, yplxFilter) — backend bo qua yplx
    // khi thieu code nen rows vao la tat ca loai nhu tren.
    expect(filterDrugUsage(rows, '', parseYplxFilter('1')).map((r) => r.yfCode)).toEqual(['5', '6']);
    expect(filterDrugUsage(rows, '', parseYplxFilter(' 1 ')).map((r) => r.yfCode)).toEqual(['5', '6']);
    expect(filterDrugUsage(rows, '', parseYplxFilter('2')).map((r) => r.yfCode)).toEqual(['9', '10']);
    expect(filterDrugUsage(rows, '', parseYplxFilter(''))).toHaveLength(4);
    expect(filterDrugUsage(rows, '', parseYplxFilter(' 9 '))).toHaveLength(4);
  });

  it('q va yplx cung ap: q khop ca hai loai nhung yplx cat dung loai', () => {
    expect(filterDrugUsage(rows, 'uong', parseYplxFilter('1')).map((r) => r.yfCode)).toEqual(['5', '6']);
    expect(filterDrugUsage(rows, 'uong', parseYplxFilter('2'))).toHaveLength(0);
    expect(filterDrugUsage(rows, 'sac', parseYplxFilter('2')).map((r) => r.yfCode)).toEqual(['9', '10']);
    expect(filterDrugUsage(rows, 'sac', parseYplxFilter(''))).toHaveLength(2);
  });

  it('khoa caller dashboard: filtered dung filterDrugUsage(drugs, q, yplxFilter)', () => {
    const page = src('src/app/page.tsx');
    expect(page).toContain('const filtered = drugs ? filterDrugUsage(drugs, q, yplxFilter) : null;');
    expect(page).toContain('getMediUsageList(undefined, yplx)');
    // The tong giu tong tham chieu (verify-1878 muc 3 luu y phu),
    // bang/phan trang theo filtered da loc.
    expect(page).toContain('formatNumber(drugs.length)');
    expect(page).toContain('formatNumber(filtered.length)');
  });
});

describe('dot-1895 recent-lookups field/ywlx trim', () => {
  it('parse localStorage: field/ywlx quanh khoang trang giu entry, chuan hoa da trim', () => {
    const raw = JSON.stringify([
      { code: '10000', name: 'A Binh', at, field: ' kh ', ywlx: ' 2 ' },
      { code: '10001', name: null, at, field: 'mzh', ywlx: '1' },
      { code: '10002', name: null, at },
    ]);
    expect(parseRecentLookups(raw)).toEqual([
      { code: '10000', name: 'A Binh', at, field: 'kh', ywlx: '2' },
      { code: '10001', name: null, at, field: 'mzh', ywlx: '1' },
      { code: '10002', name: null, at },
    ]);
  });

  it('field/ywlx la (ke ca so/object/null) van loai entry nhu cu', () => {
    for (const bad of [
      { field: ' xx ' },
      { field: 1 },
      { field: null },
      { ywlx: ' 3 ' },
      { ywlx: 1 },
      { ywlx: {} },
    ]) {
      const raw = JSON.stringify([{ code: '10000', name: null, at, ...bad }]);
      expect(parseRecentLookups(raw)).toEqual([]);
      expect(isRecentLookup({ code: '10000', name: null, at, ...bad })).toBe(false);
    }
    expect(isRecentLookup({ code: '10000', name: null, at, field: ' zyh ', ywlx: ' 1' })).toBe(true);
  });

  it('addRecentLookup: entry + list cu field/ywlx quanh khoang trang khong mat', () => {
    const out = addRecentLookup(
      [{ code: '10000', name: null, at, field: ' kh ' as never, ywlx: ' 2 ' as never }],
      { code: '10001', name: null, at, field: ' zyh ' as never, ywlx: ' 1 ' as never },
    );
    expect(out).toEqual([
      { code: '10001', name: null, at, field: 'zyh', ywlx: '1' },
      { code: '10000', name: null, at, field: 'kh', ywlx: '2' },
    ]);
    // Gia tri la khi add: bo field/ywlx, khong bia mac dinh.
    expect(
      addRecentLookup([], { code: '10002', name: null, at, field: 'xx' as never, ywlx: '3' as never }),
    ).toEqual([{ code: '10002', name: null, at }]);
  });
});
