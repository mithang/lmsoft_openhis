import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RegRecordRowSchema } from '@/lib/settapi';
import { bffObject, bffObjectRows } from '@/lib/bff-envelope';

/**
 * dot-1786 Sett residual (stacked dot-1778 1b6364c5c, base V2.2 544f734ca).
 * 1) FIX-FORWARD bắt buộc verify dot-1770 + dot-1778 FAIL: RegRecord
 *    allowlist 8 field strip mất mjzbz/ghzt mà visit-timeline đọc ->
 *    thêm 2 field loose thành đúng 10, patid/cột chưa consumer/field lạ
 *    vẫn strip. Test dot-1770 khóa tập key đã cập nhật theo.
 * 2) Typed narrowing envelope unknown lớp còn lại dot-1778 ghi residual:
 *    CashierDesk/DoctorSchedule/DrugUsageDictionary (3)/DischargeList/
 *    InHosList hết cast ok:boolean/data Row-Page, data/pagination qua
 *    bffObject, rows qua bffObjectRows, DrugUsage dựng page tường minh
 *    (pageOf) thay spread cast. Literal dot-1602 CashierDesk total +
 *    DoctorSchedule Array.isArray(json.data) giữ nguyên.
 * Residual ghi vòng sau: fetchJson helper 6 file (ok:boolean sau bffObject
 * normalize), QueueBoard, SettParityPanel, ChangePasswordForm; catalogue
 * select-* denylist; svcOrganizeId/formatCellValue parent quyết.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

describe('dot-1786 fix-forward RegRecord allowlist 10 field', () => {
  it('giữ mjzbz/ghzt chuỗi + 8 field cũ, patid/password/field lạ strip, đúng 10 key', () => {
    const parsed = RegRecordRowSchema.parse({
      mzh: '2410221740001', kh: '10000', xm: 'A Binh', blh: '11000',
      ghf: 0, zlf: 5, ghrq: '2024-10-22 17:33:16', brxz: '0',
      mjzbz: '12', ghzt: '1',
      patid: 'PAT_BI_LO', ghnm: 'GH001', ks: 'K01', ScheduId: 'S1',
      futureSensitiveField: 'KHONG_DUOC_LO', userPassword: 'HASH_BI_LO',
    }) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      'blh', 'brxz', 'ghf', 'ghrq', 'ghzt', 'kh', 'mjzbz', 'mzh', 'xm', 'zlf',
    ]);
    expect(parsed['mjzbz']).toBe('12');
    expect(parsed['ghzt']).toBe('1');
    expect(parsed['ghf']).toBe(0);
    expect(parsed['patid']).toBeUndefined();
    expect(parsed['ghnm']).toBeUndefined();
  });

  it('mjzbz/ghzt loose: số hữu hạn qua, field hỏng bỏ không vỡ dòng, null giữ', () => {
    const parsed = RegRecordRowSchema.parse({
      mzh: 'MZ1', mjzbz: 12, ghzt: 1,
    }) as Record<string, unknown>;
    expect(parsed['mjzbz']).toBe(12);
    expect(parsed['ghzt']).toBe(1);
    const broken = RegRecordRowSchema.parse({
      mzh: 'MZ2', mjzbz: { hong: true }, ghzt: true,
    }) as Record<string, unknown>;
    expect(broken['mjzbz']).toBeUndefined();
    expect(broken['ghzt']).toBeUndefined();
    expect(broken['mzh']).toBe('MZ2');
    const nulled = RegRecordRowSchema.parse({
      mzh: 'MZ3', mjzbz: null, ghzt: null,
    }) as Record<string, unknown>;
    expect(nulled['mjzbz']).toBeNull();
    expect(nulled['ghzt']).toBeNull();
  });

  it('source: schema strip + 2 field loose, hết khẳng định chỉ 8 field', () => {
    const s = src('src/lib/settapi.ts');
    const a = s.indexOf('export const RegRecordRowSchema');
    const slice = s.slice(a, s.indexOf('export async function getOutpatRegRecord', a));
    expect(slice).toContain('mjzbz: looseRegRecordText');
    expect(slice).toContain('ghzt: looseRegRecordText');
    expect(slice).toContain('.strip();');
    expect(slice).not.toContain('.passthrough()');
    expect(s).not.toContain('chỉ đọc 8 field');
    expect(s).toContain('allowlist đúng 10 field');
  });
});

describe('dot-1786 typed envelope unknown (5 client, 7 cast)', () => {
  it('behavior bffObject/bffObjectRows: data mảng/chuỗi -> null, rows giữ object thật', () => {
    expect(bffObject([{ rows: [] }])).toBeNull();
    expect(bffObject('hong')).toBeNull();
    expect(bffObject(null)).toBeNull();
    expect(bffObject({ rows: [], total: 0 })).toEqual({ rows: [], total: 0 });
    expect(bffObjectRows([{ mzh: '1' }, null, 'x', 3, ['y'], { mzh: '2' }])).toEqual([
      { mzh: '1' }, { mzh: '2' },
    ]);
    expect(bffObjectRows('khong-phai-mang')).toEqual([]);
  });

  it('CashierDesk/DoctorSchedule unknown + bffObject/bffObjectRows, literal dot-1602 giữ', () => {
    const cash = src('src/components/CashierDesk.tsx');
    expect(cash).toContain('ok?: unknown;');
    expect(cash).toContain('data: bffObject(raw.data)');
    expect(cash).toContain('bffObjectRows<CashierDeskRow>(json.data.rows)');
    expect(cash).toContain('bffCount(json.data.total, rows.length)');
    expect(cash).not.toContain('ok: boolean');
    expect(cash).not.toContain('unpaidCases: number');
    const doc = src('src/components/DoctorSchedule.tsx');
    expect(doc).toContain('pagination?: unknown;');
    expect(doc).toContain('pagination: bffObject(raw.pagination)');
    expect(doc).toContain('bffObjectRows<BookingRow>(json.data)');
    expect(doc).toContain('!Array.isArray(json.data)');
    expect(doc).not.toContain('ok: boolean');
    expect(doc).not.toContain('data?: BookingRow[]');
  });

  it('DrugUsage 3 cast unknown + pageOf tường minh, hết spread cast Page', () => {
    const drug = src('src/components/DrugUsageDictionary.tsx');
    expect(count(drug, 'ok?: unknown; error?: unknown; data?: unknown')).toBe(3);
    expect(count(drug, 'data: bffObject(raw.data)')).toBe(3);
    expect(drug).toContain('setUsage(pageOf<DrugUsage>(json.data, up))');
    expect(drug).toContain('setForms(pageOf<JoinedFormulation>(json.data, fp))');
    expect(drug).toContain('bffObjectRows<JoinedFormulation>(json.data.rows)');
    expect(drug).not.toContain('ok: boolean');
    expect(drug).not.toContain('data?: UsagePage');
    expect(drug).not.toContain('data?: FormPage');
    expect(drug).not.toContain('{ ...json.data, rows:');
  });

  it('Discharge/InHos envelope unknown, guard + bffObjectRows giữ nguyên', () => {
    for (const f of ['src/components/DischargeList.tsx', 'src/components/InHosList.tsx']) {
      const s = src(f);
      expect(s, f).toContain('ok?: unknown; data?: unknown; error?: unknown');
      expect(s, f).toContain('!Array.isArray(json.data)');
      expect(s, f).toContain('bffObjectRows<Row>(json.data)');
      expect(s, f).not.toContain('ok: boolean');
    }
  });
});
