/**
 * dot-1561 — residual chắc chắn còn lại sau dot-1547 (stacked 5fe675735):
 * 1) PatientLookup.val là bản sao formatStatementValue trước dot-1531/1545:
 *    object/array -> "[object Object]"/"1,2", rỗng/toàn khoảng trắng -> ô
 *    trống, Infinity -> "∞"; queno/zyts (count) chưa qua formatCountValue
 *    dot-1545; ghf/zlf Infinity -> "∞ ₫".
 * 2) compareVisits còn String(queno) thô (asNumber merge chỉ chặn NaN nên
 *    Infinity lọt), text rỗng/object runtime hiện trống/"BS   ", cờ
 *    different tính trên giá trị thô nên hai ô cùng '—' vẫn tô khác.
 * 3) CSV: escapeCsvCell/text String(value) cho object/array ->
 *    "[object Object]"/"1,2" lọt ra file (generic PatientLookup), bool qua
 *    text() thành "true"/"false" lệch Có/Không của escapeCsvCell.
 * Nay fail-closed như dot-1531/1545: 0 thật/chuỗi thật/số hữu hạn giữ
 * nguyên (CSV giữ số thô cho Excel), còn lại -> '—' hiển thị / '' CSV.
 * Không đổi payload/amount/write — chỉ hiển thị + ô CSV.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatCountValue } from '@/lib/booking-esb';
import {
  csvLine,
  escapeCsvCell,
  genericRowsToSection,
  paymentObjectGroupsToSection,
  queueRowsToSection,
  visitTimelineToSection,
} from '@/lib/csv-export';
import { formatStatementValue } from '@/lib/itemized-statement';
import { compareVisits, type VisitTimelineEntry } from '@/lib/visit-timeline';

const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

function entry(patch: Record<string, unknown> = {}): VisitTimelineEntry {
  return {
    mzh: '2410120860003',
    kh: '10000',
    name: 'A Binh',
    blh: null,
    visitDate: '2024-10-12 17:08:11',
    ksmc: 'Khoa Noi',
    ysxm: 'Nguyen Van A',
    queno: 3,
    ghf: 0,
    zlf: 15,
    brxz: '1',
    brxzmc: 'Tu chi tra',
    mjzbz: '1',
    mjzbzValue: 'Kham thuong',
    ghzt: null,
    sex: null,
    sexValue: null,
    birth: null,
    nlshow: null,
    province: null,
    city: null,
    county: null,
    address: null,
    contPerName: null,
    contPerPhone: null,
    contPerRel: null,
    contPerRelValue: null,
    contactNum: null,
    zjlx: null,
    zjlxValue: null,
    zjh: null,
    maritalStatus: null,
    maritalStatusValue: null,
    status: null,
    statusValue: null,
    ybjsh: null,
    sbbh: null,
    sources: ['reg-record', 'registration'],
    ...patch,
  } as VisitTimelineEntry;
}

const byKey = (a: VisitTimelineEntry, b: VisitTimelineEntry) =>
  Object.fromEntries(compareVisits(a, b).map((r) => [r.key, r]));

describe('dot-1561 PatientLookup residual', () => {
  it('val dùng chung formatStatementValue fail-closed, queno/zyts qua formatCountValue', () => {
    const lookup = src('components/PatientLookup.tsx');
    expect(lookup).toContain('formatStatementValue(v)');
    expect(lookup).toContain('formatCountValue(r.queno)');
    expect(lookup).toContain('formatCountValue(r.zyts)');
    expect(lookup).not.toContain('return String(v)');
    // Hành vi helper mà val/queno/zyts nay dựa vào (dot-1531/1545).
    for (const v of [{ a: 1 }, [1, 2], '', '   ', Infinity, -Infinity, NaN, null, undefined]) {
      expect(formatStatementValue(v)).toBe('—');
    }
    expect(formatStatementValue(0)).toBe('0');
    expect(formatStatementValue('0')).toBe('0');
    expect(formatStatementValue(37.5)).toBe('37,50');
    expect(formatStatementValue(true)).toBe('Có');
    for (const v of [{}, [], '', 'abc', true, Infinity, NaN, null]) {
      expect(formatCountValue(v)).toBe('—');
    }
    expect(formatCountValue(0)).toBe('0');
    expect(formatCountValue(3)).toBe('3');
  });

  it('ghf/zlf chỉ chặn non-finite, không đổi format số tiền hữu hạn', () => {
    const lookup = src('components/PatientLookup.tsx');
    expect(lookup).toContain('Number.isFinite(r.ghf)');
    expect(lookup).toContain('Number.isFinite(r.zlf)');
  });
});

describe('dot-1561 compareVisits residual', () => {
  it('queno Infinity/NaN/object/bool/rỗng -> — và không khác null; 0 thật giữ 0, khác null', () => {
    for (const bad of [Infinity, -Infinity, NaN, {}, [], true, '', 'abc', null]) {
      const rows = byKey(entry({ queno: bad }), entry({ queno: null }));
      expect(rows.queno.a).toBe('—');
      expect(rows.queno.b).toBe('—');
      expect(rows.queno.different).toBe(false);
    }
    const zero = byKey(entry({ queno: 0 }), entry({ queno: null }));
    expect(zero.queno.a).toBe('0');
    expect(zero.queno.different).toBe(true);
    const same = byKey(entry({ queno: 3 }), entry({ queno: 3 }));
    expect(same.queno.a).toBe('3');
    expect(same.queno.different).toBe(false);
    const timeline = src('lib/visit-timeline.ts');
    expect(timeline).toContain('formatCountValue(a.queno)');
    expect(timeline).not.toContain('String(a.queno)');
  });

  it('text rỗng/toàn khoảng trắng/object -> —, không khác null; fallback mã khi tên rỗng', () => {
    const rows = byKey(
      entry({ ksmc: '   ', ysxm: {}, visitDate: '  ', brxzmc: '', brxz: '0', mjzbzValue: ' ', mjzbz: '12' }),
      entry({ ksmc: null, ysxm: null, visitDate: null, brxzmc: null, brxz: '0', mjzbzValue: null, mjzbz: '12' }),
    );
    expect(rows.ksmc.a).toBe('—');
    expect(rows.ksmc.different).toBe(false);
    expect(rows.ysxm.a).toBe('—');
    expect(rows.ysxm.different).toBe(false);
    expect(rows.visitDate.a).toBe('—');
    expect(rows.visitDate.different).toBe(false);
    expect(rows.brxzmc.a).toBe('Mã 0');
    expect(rows.brxzmc.different).toBe(false);
    expect(rows.status.a).toBe('Mã 12');
    expect(rows.status.different).toBe(false);
    // Giá trị thật giữ nguyên.
    const real = byKey(entry(), entry());
    expect(real.ksmc.a).toBe('Khoa Noi');
    expect(real.ysxm.a).toBe('BS Nguyen Van A');
    expect(real.brxzmc.a).toBe('Tu chi tra');
    expect(real.status.a).toBe('Kham thuong');
    expect(real.visitDate.a).toContain('12/10/2024');
  });

  it('fee non-finite -> —, không khác null; fee hữu hạn/0 giữ nguyên', () => {
    const rows = byKey(
      entry({ ghf: Infinity, zlf: NaN }),
      entry({ ghf: null, zlf: null }),
    );
    expect(rows.ghf.a).toBe('—');
    expect(rows.ghf.different).toBe(false);
    expect(rows.zlf.a).toBe('—');
    expect(rows.zlf.different).toBe(false);
    expect(rows.totalFee.a).toBe('—');
    expect(rows.totalFee.different).toBe(false);
    const real = byKey(entry({ ghf: 0, zlf: 15 }), entry({ ghf: 0, zlf: 15 }));
    expect(real.ghf.a.replace(/\s/g, ' ')).toContain('0 ₫');
    expect(real.totalFee.a.replace(/\s/g, ' ')).toContain('15 ₫');
    expect(real.totalFee.different).toBe(false);
  });
});

describe('dot-1561 CSV object residual', () => {
  it('escapeCsvCell: object/array/Date/hàm/symbol/bigint -> ô trống, không [object Object]', () => {
    for (const v of [{ a: 1 }, [1, 2], ['=cmd'], new Date(0), () => 1, Symbol('x'), 10n]) {
      expect(escapeCsvCell(v)).toBe('');
    }
    expect(csvLine([{ a: 1 }, [1, 2], 'A Binh', 0, null])).toBe(',,A Binh,0,');
    // Giữ nguyên quy tắc cũ cho giá trị thật.
    expect(escapeCsvCell(0)).toBe('0');
    expect(escapeCsvCell(37.5)).toBe('37.5');
    expect(escapeCsvCell(true)).toBe('Có');
    expect(escapeCsvCell(false)).toBe('Không');
    expect(escapeCsvCell('=2+5')).toBe("'=2+5");
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell(Infinity)).toBe('');
    expect(escapeCsvCell(NaN)).toBe('');
  });

  it('genericRowsToSection (PatientLookup CSV): object/array -> trống, bool -> Có/Không, số thô giữ nguyên', () => {
    const section = genericRowsToSection('Đơn hàng', [
      { mzh: '2410120860003', ghf: 15, flag: true, nested: { a: 1 }, list: [1, 2], empty: null },
      { mzh: '2410221740001', ghf: 0, flag: false, nested: null, list: null, empty: '' },
    ]);
    const line0 = csvLine(section.rows[0]);
    expect(line0).not.toContain('[object Object]');
    expect(line0).not.toContain('1,2');
    expect(line0).toContain('Có');
    expect(line0).toContain('15');
    const line1 = csvLine(section.rows[1]);
    expect(line1).toContain('Không');
    expect(section.rows[1]).toContain(0);
  });

  it('section typed qua text(): bool -> Có/Không, object/non-finite -> trống, số hữu hạn thô', () => {
    const queue = queueRowsToSection([
      { queno: 3, brxm: { a: 1 }, mjzbzValue: true } as never,
      { queno: Infinity, brxm: 'A Binh', mjzbzValue: false } as never,
      { queno: 0, brxm: 'B', mjzbzValue: null } as never,
    ]);
    expect(queue.rows[0][0]).toBe(3);
    expect(queue.rows[0][1]).toBe('');
    expect(queue.rows[0][7]).toBe('Có');
    expect(queue.rows[1][0]).toBe('');
    expect(queue.rows[1][7]).toBe('Không');
    expect(queue.rows[2][0]).toBe(0);

    const timeline = visitTimelineToSection([
      entry({ ghf: Infinity, zlf: 15 }) as never,
      entry({ ghf: 0, zlf: 15 }) as never,
      entry({ ghf: null, zlf: null }) as never,
    ]);
    expect(timeline.rows[0][7]).toBe('');
    expect(timeline.rows[0][8]).toBe(15);
    expect(timeline.rows[0][9]).toBe('');
    expect(timeline.rows[1][9]).toBe(15);
    expect(timeline.rows[2][9]).toBe('');

    const groups = paymentObjectGroupsToSection([
      { label: 'Tu chi tra', count: 2, feeCases: 1, totalFee: 15, avgFee: 15 },
      { label: { a: 1 }, count: {}, feeCases: Infinity, totalFee: NaN, avgFee: null } as never,
    ]);
    expect(groups.rows[0]).toEqual(['Tu chi tra', 2, 1, 15, 15]);
    expect(groups.rows[1]).toEqual(['', '', '', '', '']);
  });
});
