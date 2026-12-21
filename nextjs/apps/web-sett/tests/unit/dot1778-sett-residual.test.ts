import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bffErrorText, bffNoteText, bffObjectRows } from '@/lib/bff-envelope';

/**
 * dot-1778 Sett residual (stacked dot-1770 9ec03a32e, base V2.2 544f734ca).
 * Typed narrowing tĩnh lớp envelope còn lại mà dot-1770 ghi residual:
 * BillUnpaidLookup/ItemizedStatement/LisReportSearch/OrderSearch/
 * ShiftHandoverBoard/OpsDashboard cast thẳng ok:boolean + data?:Row[]
 * trong khi runtime chưa tin cậy — đổi unknown + |null, giữ nguyên guard
 * Array.isArray + bffObjectRows/bffErrorText/bffNoteText sẵn có; OpsDashboard
 * thay 3 filter tay bằng bffObjectRows (cùng predicate object thường).
 * Hành vi/payload/endpoint giữ nguyên. Không quyết: svcOrganizeId fallback
 * org demo, formatCellValue package, allowlist catalogue select-*.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

describe('dot-1778 envelope unknown (behavior helper caller dựa vào)', () => {
  it('bffObjectRows giữ dòng object thật (kể cả 0/blank), bỏ entry hỏng', () => {
    const rows = bffObjectRows<{ mzh: string; ghf: number }>([
      { mzh: '2410221740001', ghf: 0 },
      null,
      'chuoi-gia',
      42,
      ['mang-gia'],
      { mzh: '', ghf: 5 },
    ]);
    expect(rows).toEqual([
      { mzh: '2410221740001', ghf: 0 },
      { mzh: '', ghf: 5 },
    ]);
    expect(bffObjectRows(null)).toEqual([]);
    expect(bffObjectRows({ list: [] })).toEqual([]);
    expect(bffObjectRows(undefined)).toEqual([]);
  });

  it('error/note lạ không lọt state chuỗi, chuỗi thật giữ nguyên', () => {
    expect(bffErrorText('Lỗi thật', 'fallback')).toBe('Lỗi thật');
    expect(bffErrorText({ code: 1 }, 'fallback')).toBe('fallback');
    expect(bffErrorText('   ', 'fallback')).toBe('fallback');
    expect(bffErrorText(null, 'fallback')).toBe('fallback');
    expect(bffNoteText('Ghi chú thật')).toBe('Ghi chú thật');
    expect(bffNoteText(['x'])).toBeNull();
    expect(bffNoteText(undefined)).toBeNull();
  });
});

describe('dot-1778 source: 6 client không còn cast thẳng envelope', () => {
  const files: Array<[string, number]> = [
    ['src/components/BillUnpaidLookup.tsx', 2],
    ['src/components/ItemizedStatement.tsx', 4],
    ['src/components/LisReportSearch.tsx', 2],
    ['src/components/OrderSearch.tsx', 1],
    ['src/components/ShiftHandoverBoard.tsx', 2],
  ];

  it.each(files)('%s: đúng số envelope unknown, hết ok: boolean', (rel, n) => {
    const s = src(rel);
    expect(count(s, 'dot-1778 envelope unknown')).toBe(n);
    expect(s).not.toContain('ok: boolean');
    expect(s).not.toContain('data?: BookingRow[]');
    expect(s).not.toContain('data?: StatementRow[]');
    expect(s).not.toContain('data?: Row[]');
    // Guard runtime sẵn có giữ nguyên cho từng envelope.
    expect(count(s, 'json?.ok !== true || !Array.isArray(json.data)')).toBe(n);
    expect(count(s, 'bffObjectRows<')).toBe(n);
  });

  it('OpsDashboard: 3 envelope unknown + bffObjectRows thay filter tay', () => {
    const s = src('src/components/OpsDashboard.tsx');
    expect(s).toContain(
      // dot-1985: import thêm bffObject (dot-1801 pagination).
      "import { bffErrorText, bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';",
    );
    expect(s).not.toContain('ok: boolean');
    expect(s).not.toContain('list?: OpdRow[]');
    expect(s).not.toContain('data?: InHosRow[]');
    expect(s).not.toContain('data?: PaymentObjectRegRecordRow[]');
    expect(s).not.toContain("filter((r) => typeof r === 'object'");
    expect(s).toContain('loadedOpd = bffObjectRows<OpdRow>(regData.list);'); // dot-1801
    expect(s).toContain('loadedInh = bffObjectRows<InHosRow>(inhJson.data);');
    expect(s).toContain(
      'allRecords.push(...bffObjectRows<PaymentObjectRegRecordRow>(json.data));',
    );
    expect(count(s, 'ok?: unknown;')).toBe(3);
    // Guard pha 1/pha 2 giữ nguyên.
    expect(s).toContain('regJson.ok !== true || !regData || !Array.isArray(regData.list)'); // dot-1801
    expect(s).toContain('inhJson.ok !== true || !Array.isArray(inhJson.data)');
    expect(s).toContain('json?.ok !== true || !Array.isArray(json.data)');
  });
});
