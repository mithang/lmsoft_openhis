import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatTextValue } from '@/lib/money';
import { isDischarged } from '@/lib/ops-dashboard';

/**
 * dot-1909 Sett residual (stacked dot-1905 aa36de6bd, base V2.2
 * 544f734ca). Verify dot-1905 PASS tinh, khong fix-forward (doc truoc commit); verify dot-1901
 * PASS tinh, ghi chu nho: formatTextValue(' 1 ') chua trim
 * (money.ts) nen nhan ma la dem trang thua khoang trang hien thi.
 * Ra caller truoc khi sua: tat ca la o hien thi ten/ma/khoa, khoa
 * React (OpsDashboard), so !== '—', join ', ' (DrugUsageDictionary),
 * aria-label (QueueBoard) tren dong tho cast thang (dashboard,
 * Ops/AdminOps, Queue/Cashier, search typed, chon-co-so org/operator)
 * — khong lop trim upstream, khong caller nao can giu dem trang co
 * chu dich. Nhan anh em da trim tu truoc: bffKeyText, flagLabel,
 * zybzLabel, mzzybzLabel, ops nonEmpty, drugCodeText.
 * Ra them nhan ma/status tuong tu: Upcoming/Visit `Ma ${entry...}`,
 * InHosList/ShiftHandover zybz === '3', displayIdentityValue,
 * compareVisits — entry deu qua asString/toDischargeEntry/
 * contactIdentityFrom* da trim upstream nen khong sua (khong chung
 * minh duoc duong tho that), chi ghi rationale.
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901, trim
 * users dot-1905. Khong dung svcOrganizeId, money/BHYT engine,
 * select-*, formatCellValue i18n, hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1909 formatTextValue trim dem trang', () => {
  it('ma/ten dem trang trim hai dau, khoang trang trong giu nguyen', () => {
    expect(formatTextValue(' 1 ')).toBe('1');
    expect(formatTextValue(' 01000 ')).toBe('01000');
    expect(formatTextValue('  A Binh  ')).toBe('A Binh');
    expect(formatTextValue('\tKS01\n')).toBe('KS01');
    // nhan OpsDashboard: khong con "Trang thai ma  1 " thua khoang trang
    expect(`Trạng thái mã ${formatTextValue(' 1 ')}`).toBe('Trạng thái mã 1');
  });

  it('blank/runtime la van —, so huu han/0 that giu', () => {
    for (const v of [null, undefined, '', '   ', true, {}, [], Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(formatTextValue(v)).toBe('—');
    }
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue(3)).toBe('3');
  });

  it('literal lock: goc trim, khoa cu dot1590 cap nhat, giu dot-1895/1901/1905', () => {
    expect(src('src/lib/money.ts')).toContain("v.trim() === '' ? '—' : v.trim()");
    expect(src('tests/unit/dot1590-sett-residual.test.ts')).toContain(
      "expect(formatTextValue(' 01000 ')).toBe('01000');",
    );
    expect(src('src/components/OpsDashboard.tsx')).toContain(
      '`Trạng thái mã ${formatTextValue(r.zybz)}`',
    );
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(src('src/lib/users.ts')).toContain('r.departmentCode.trim().toLowerCase() === want');
    expect(src('src/lib/users.ts')).toContain('r.account.trim().toLowerCase() === want');
  });
});
