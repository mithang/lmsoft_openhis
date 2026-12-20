import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  InHosPatientRowSchema,
  RegistrationListSchema,
  RegRecordRowSchema,
} from '@/lib/settapi';

/**
 * dot-1770 Sett residual (stacked dot-1764 2166f089a, base V2.2 544f734ca;
 * verify dot-1764 CONDITIONAL PASS xuất hiện trước commit, không
 * fix-forward mới; verify dot-1754 CONDITIONAL PASS giữ điều kiện chain).
 * 1) Catalogue/row allowlist nơi schema + consumer trong repo chứng minh
 *    được: RegRecordRow 10 field (8 cũ + mjzbz/ghzt fix-forward
 *    dot-1786 theo verify dot-1770 FAIL), InHosPatientRow 7 field cũ + 5 field
 *    passthrough consumer đã đọc (cyrq/zybz/brxzmc/nl/xb), pagination
 *    registration 4 field — `.strip()` thay `.passthrough()`, field lạ
 *    không lọt về browser. Dòng registration vẫn passthrough (lock
 *    dot-1345 contact-identity), select-* zdinfo/dic_jx/dic_sfdl +
 *    LisReport/Booking/dynamic-column vẫn denylist, không bịa cột.
 * 2) Typed narrowing tĩnh: envelope RegRecordSearch/InHosPatientSearch/
 *    RegistrationSearch/DeptWaitingBoard unknown + guard/bffObjectRows/
 *    bffCount thay cast thẳng ok:boolean/data?:Row[].
 * Không quyết: svcOrganizeId fallback org demo, formatCellValue package.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1770 row allowlist strip (schema + consumer đã chứng minh)', () => {
  it('RegRecordRowSchema giữ đúng 10 field (gồm mjzbz/ghzt timeline đọc), patid/field lạ strip', () => {
    const parsed = RegRecordRowSchema.parse({
      mzh: '2410221740001', kh: '10000', xm: 'A Binh', blh: '11000',
      ghf: 0, zlf: 5, ghrq: '2024-10-22 17:33:16', brxz: '0',
      mjzbz: '12', ghzt: '1',
      patid: 'PAT_BI_LO', futureSensitiveField: 'KHONG_DUOC_LO', userPassword: 'HASH_BI_LO',
    }) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      'blh', 'brxz', 'ghf', 'ghrq', 'ghzt', 'kh', 'mjzbz', 'mzh', 'xm', 'zlf',
    ]);
    expect(parsed['ghf']).toBe(0);
    expect(parsed['zlf']).toBe(5);
    expect(parsed['mjzbz']).toBe('12');
    expect(parsed['ghzt']).toBe('1');
    expect(parsed['patid']).toBeUndefined();
  });

  it('InHosPatientRowSchema giữ hợp 12 field consumer đọc, field lạ bị strip', () => {
    const parsed = InHosPatientRowSchema.parse({
      zyh: '01000', xm: 'A Binh', kh: '10000', bqmc: 'Khu 1', cw: '01',
      ryrq: '2024-10-16', zyts: 8, cyrq: '2024-10-24', zybz: '3',
      brxzmc: 'Tu chi tra', nl: '25 tuoi', xb: '1',
      futureSensitiveField: 'KHONG_DUOC_LO', sfzh: '001122334455',
    }) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      'bqmc', 'brxzmc', 'cw', 'cyrq', 'kh', 'nl', 'ryrq', 'xb', 'xm',
      'zybz', 'zyh', 'zyts',
    ]);
    expect(parsed['cyrq']).toBe('2024-10-24');
    expect(parsed['zybz']).toBe('3');
  });

  it('InHos 5 field mới loose: zybz số 3 qua, field hỏng bỏ không vỡ cả dòng', () => {
    const parsed = InHosPatientRowSchema.parse({
      zyh: '01000', zybz: 3, cyrq: { hong: true }, nl: true, xb: null,
    }) as Record<string, unknown>;
    expect(parsed['zybz']).toBe(3);
    expect(parsed['cyrq']).toBeUndefined();
    expect(parsed['nl']).toBeUndefined();
    expect(parsed['xb']).toBeNull();
    expect(parsed['zyh']).toBe('01000');
  });

  it('pagination registration chỉ giữ 4 field đã khai, dòng registration vẫn passthrough', () => {
    const parsed = RegistrationListSchema.parse({
      list: [{ mzh: 'MZ1', zjh: '001122', birth: '2000-01-01' }],
      pagination: { page: 1, rows: 10, records: 1, total: 1, futureField: 'LO' },
    });
    expect(Object.keys(parsed.pagination ?? {}).sort()).toEqual([
      'page', 'records', 'rows', 'total',
    ]);
    expect(parsed.pagination?.records).toBe(1);
    // Lock dot-1345: contact-identity cần field ngoài schema khai.
    const row = parsed.list[0] as Record<string, unknown>;
    expect(row['zjh']).toBe('001122');
    expect(row['birth']).toBe('2000-01-01');
  });

  it('source: 3 schema strip, không còn passthrough ở đúng các schema đó', () => {
    const s = src('src/lib/settapi.ts');
    const slice = (from: string, to: string) => {
      const a = s.indexOf(from);
      const b = s.indexOf(to, a);
      expect(a, from).toBeGreaterThanOrEqual(0);
      expect(b, to).toBeGreaterThan(a);
      return s.slice(a, b);
    };
    expect(slice('export const RegRecordRowSchema', 'export async function getOutpatRegRecord'))
      .toContain('.strip();');
    expect(slice('export const RegRecordRowSchema', 'export async function getOutpatRegRecord'))
      .not.toContain('.passthrough()');
    expect(slice('export const InHosPatientRowSchema', 'export async function getInHosPatientQuery'))
      .toContain('.strip();');
    expect(slice('export const InHosPatientRowSchema', 'export async function getInHosPatientQuery'))
      .not.toContain('.passthrough()');
    for (const f of ['cyrq: loosePatientText', 'zybz: loosePatientText', 'brxzmc: loosePatientText', 'nl: loosePatientText', 'xb: loosePatientText']) {
      expect(s).toContain(f);
    }
  });
});

describe('dot-1770 typed envelope unknown (4 client)', () => {
  it('RegRecord/InHos envelope unknown, guard + bffObjectRows giữ nguyên', () => {
    const reg = src('src/components/RegRecordSearch.tsx');
    expect(reg).toContain('ok?: unknown; error?: unknown; data?: unknown');
    expect(reg).not.toContain('ok: boolean; error?: string; data?: RegRecordRow[]');
    expect(reg).toContain('bffObjectRows<RegRecordRow>(json.data)');
    const inh = src('src/components/InHosPatientSearch.tsx');
    expect(inh).toContain('ok?: unknown; error?: unknown; note?: unknown; data?: unknown');
    expect(inh).not.toContain('ok: boolean; error?: string; note?: string; data?: InHosRow[]');
    expect(inh).toContain('bffObjectRows<InHosRow>(json.data)');
    expect(inh).toContain('bffNoteText(json?.note)');
  });

  it('Registration/DeptWaiting list+records unknown, bffCount literal cũ giữ', () => {
    const reg = src('src/components/RegistrationSearch.tsx');
    expect(reg).toContain('data?: unknown; // dot-1801: data/pagination qua bffObject duoi');
    expect(reg).not.toContain('list: RegRow[]');
    expect(reg).toContain('bffObjectRows<RegRow>(data.list)'); // dot-1801
    expect(reg).toContain('bffCount(bffObject(data.pagination)?.records, list.length)'); // dot-1801
    const dept = src('src/components/DeptWaitingBoard.tsx');
    expect(dept).toContain('data?: unknown; // dot-1801: data/pagination qua bffObject duoi');
    expect(dept).not.toContain('list: QueueRow[]');
    expect(dept).toContain('bffObjectRows<QueueRow>(data.list)'); // dot-1801
    // Literal dot-1734/dot-1602 lớp: tổng + fetchedCount giữ nguyên.
    expect(dept).toContain('setTotal(bffCount(bffObject(data.pagination)?.records, list.length));'); // dot-1801
    expect(dept).toContain('setFetchedCount(list.length);');
  });
});
