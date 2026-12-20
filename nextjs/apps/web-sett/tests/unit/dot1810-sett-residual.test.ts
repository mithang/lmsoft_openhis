import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { orderNoOf, statementRowKey } from '@/lib/itemized-statement';

/**
 * dot-1810 Sett residual (stacked dot-1801 fb5ebfbfb, base V2.2 544f734ca;
 * verify dot-1801 PASS tinh, khong fix-forward bat buoc — steer controller
 * da nhan). Residual cung ho guard consumer dot-1611/1602: ban cell local
 * cuoi o BillUnpaidLookup/DoctorSchedule/ShiftHandoverBoard + sqdhOf local
 * LisReportSearch + orderNoOf itemized-statement la 5 cho Object.keys(row)
 * chua guard entry null/mang nhu moi ban lib field/cell/orderNoOf/sqdhOf;
 * sqdh Lis con khong trim — sqdh toan khoang trang thanh nut Xem chi tiet
 * gia (BFF lis-report-detail trim -> 400), sqdh quanh khoang trang gui
 * nguyen van. Nay guard dong nhat + sqdh trim/blank -> null nhu
 * patient-lookup; dong that/URL/payload khong doi. Residual ghi parent:
 * catalogue select-* denylist, svcOrganizeId, formatCellValue package,
 * hosp-api token/code/msg type (khong dung vong nay).
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const CELL_FILES = ['BillUnpaidLookup', 'DoctorSchedule', 'ShiftHandoverBoard'];

describe('dot-1810 cell local 3 component guard entry la', () => {
  for (const name of CELL_FILES) {
    it(`${name} cell guard null/mang truoc Object.keys`, () => {
      const s = src(`src/components/${name}.tsx`);
      expect(s).toContain('function cell(row: BookingRow, name: string): unknown {');
      expect(s).toContain(
        "if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;",
      );
      expect(count(s, 'Object.keys(row)')).toBe(1);
      // Guard nam truoc Object.keys (khong phai comment/noi khac).
      expect(s.indexOf("row === null || Array.isArray(row)) return undefined;")).toBeLessThan(
        s.indexOf('Object.keys(row)'),
      );
      // Consumer van bffObjectRows nhu cu, khong doi nguon du lieu.
      expect(s).toContain('bffObjectRows<BookingRow>(json.data)');
    });
  }
});

describe('dot-1810 LisReportSearch sqdhOf guard + trim nhu patient-lookup', () => {
  const s = src('src/components/LisReportSearch.tsx');
  it('guard entry la truoc Object.keys, blank -> null, khoa that trim', () => {
    expect(s).toContain('const sqdhOf = (r: Row): string | null => {');
    expect(s).toContain(
      "if (typeof r !== 'object' || r === null || Array.isArray(r)) return null;",
    );
    expect(s).toContain("return typeof v === 'string' && v.trim() ? v.trim() : null;");
    expect(s).not.toContain("return typeof v === 'string' && v ? v : null;");
    expect(s.indexOf('Array.isArray(r)) return null;')).toBeLessThan(s.indexOf('Object.keys(r)'));
    // Nut chi tiet van chi hien khi sqdh that; endpoint khong doi.
    expect(s).toContain('const sqdh = sqdhOf(r);');
    expect(s).toContain('Xem chi tiết');
    expect(s).toContain('/api/sett/lis-report-detail?');
  });
  it('replica sqdh cu vs moi: blank het nut gia, khoa that trim', () => {
    const oldSqdh = (v: unknown) => (typeof v === 'string' && v ? v : null);
    const newSqdh = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    expect(oldSqdh('   ')).toBe('   ');
    expect(newSqdh('   ')).toBeNull();
    expect(newSqdh(' SQ001 ')).toBe('SQ001');
    expect(newSqdh('SQ001')).toBe(oldSqdh('SQ001'));
    expect(newSqdh('')).toBeNull();
    expect(newSqdh(123)).toBeNull();
    expect(newSqdh(null)).toBeNull();
    expect(newSqdh({ sqdh: 'SQ001' })).toBeNull();
  });
});

describe('dot-1810 itemized orderNoOf guard entry la (behavior)', () => {
  it('entry null/mang/chuoi/so khong crash, roi ve null/dong-index', () => {
    expect(orderNoOf(null as never)).toBeNull();
    expect(orderNoOf([] as never)).toBeNull();
    expect(orderNoOf('DH001' as never)).toBeNull();
    expect(orderNoOf(123 as never)).toBeNull();
    expect(orderNoOf(undefined as never)).toBeNull();
    expect(statementRowKey(null as never, 2)).toBe('dong-2');
    expect(statementRowKey([] as never, 0)).toBe('dong-0');
  });
  it('khoa that giu nguyen nhu cu (trim, khong phan biet hoa thuong)', () => {
    expect(orderNoOf({ OrderNo: ' DH001 ' })).toBe('DH001');
    expect(orderNoOf({ orderno: 'DH009' })).toBe('DH009');
    expect(orderNoOf({ ORDERNO: 'DH010' })).toBe('DH010');
    expect(orderNoOf({ OrderNo: '   ' })).toBeNull();
    expect(orderNoOf({ OrderNo: 123 })).toBeNull();
    expect(orderNoOf({ CardNo: '10000' })).toBeNull();
    expect(statementRowKey({ OrderNo: 'DH001' }, 5)).toBe('DH001');
  });
  it('source guard dung 1 cho, truoc Object.keys', () => {
    const s = src('src/lib/itemized-statement.ts');
    expect(s).toContain(
      "if (typeof row !== 'object' || row === null || Array.isArray(row)) return null;",
    );
    expect(count(s, 'Object.keys(row)')).toBe(1);
    expect(s.indexOf('Array.isArray(row)) return null;')).toBeLessThan(s.indexOf('Object.keys(row)'));
  });
});
