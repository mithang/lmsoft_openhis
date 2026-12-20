import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatStatementValue } from '@/lib/itemized-statement';
import { formatTextValue } from '@/lib/money';
import { isDischarged } from '@/lib/ops-dashboard';
import { deptLabel } from '@/lib/queue-board';

/**
 * dot-1920 Sett residual (stacked dot-1915 97a489312, base V2.2
 * 544f734ca). Verify dot-1915 PASS tinh, khong fix-forward (xuat hien
 * truoc commit, da doc).
 * Ra render dong tho con lai: formatStatementValue + 5 helper hien thi
 * cuc bo (cell ChargeItem/DepartmentCatalog, text Users/UserDetail,
 * val OrderSearch) la anh em formatTextValue (trim dot-1909) nhung chi
 * kiem blank bang trim roi tra chuoi dem quanh nguyen ven — dong tho
 * bffObjectRows khong lop trim upstream nen ma/ten/khoa/don vi CHAR
 * dem hien thua, lech bffKeyText/deptLabel da trim (vd UsersClient
 * departmentName da trim ghep "( KS01 )" voi departmentCode dem).
 * Moi caller deu la o hien thi, khong khoa/payload/tien (OrderAmt
 * nhanh rieng khong doi), khong caller nao can dem quanh co chu dich
 * -> trim hai dau tai goc nhu dot-1909, khoang trang giua giu,
 * blank/object/bool/so huu han giu nguyen sentinel cu. Cap nhat
 * literal stale dot1545 ' abc ' -> 'abc' khong noi long.
 * Khong sua: bffErrorText/bffNoteText (bffNoteText co caller token
 * hosp-api — ngoai pham vi), CSV text() giu tho cho Excel co chu
 * dich, cell formatCellValue (i18n, cam dung), entry da trim upstream
 * (timeline/in-hos/contact/recent-lookups/ticket/recent-calls qua
 * asString/parse/formatTextValue).
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901, trim
 * users dot-1905, formatTextValue dot-1909, KioskLookup dot-1915.
 * Khong dung svcOrganizeId, money/BHYT engine, select-*,
 * formatCellValue i18n, hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1920 helper hien thi dong tho trim dem quanh', () => {
  it('formatStatementValue: dem trim, giua giu, blank/object/so/bool nhu cu', () => {
    expect(formatStatementValue('  Khoa Noi  ')).toBe('Khoa Noi');
    expect(formatStatementValue(' 2410120860003 ')).toBe('2410120860003');
    expect(formatStatementValue('Nguyen  Van  An')).toBe('Nguyen  Van  An');
    expect(formatStatementValue('0')).toBe('0');
    expect(formatStatementValue(0)).toBe('0');
    expect(formatStatementValue(15000)).toBe('15.000');
    expect(formatStatementValue(true)).toBe('Có');
    for (const v of [null, undefined, '', '   ', {}, [], Infinity, NaN]) {
      expect(formatStatementValue(v)).toBe('—');
    }
  });

  it('literal lock 5 helper cuc bo, khong con tra chuoi dem tho', () => {
    for (const f of [
      'src/components/ChargeItemCatalog.tsx',
      'src/components/DepartmentCatalog.tsx',
      'src/app/nguoi-dung/UsersClient.tsx',
      'src/app/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/components/OrderSearch.tsx',
    ]) {
      const s = src(f);
      expect(s, f).toContain("v.trim() === '' ? '—' : v.trim()");
      expect(s, f).not.toContain("v.trim() === '' ? '—' : v;");
    }
    expect(src('src/lib/itemized-statement.ts')).toContain(
      "s.trim() === '' ? '—' : s.trim()",
    );
  });

  it('giu dot-1895/1901/1905/1909/1915', () => {
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(src('src/lib/users.ts')).toContain('r.departmentCode.trim().toLowerCase() === want');
    expect(src('src/lib/users.ts')).toContain('r.account.trim().toLowerCase() === want');
    expect(formatTextValue(' 1 ')).toBe('1');
    const kiosk = src('src/components/KioskLookup.tsx');
    expect(kiosk).toContain('{deptLabel(r.ksmc)}');
    expect(deptLabel('   ')).toBe('Chưa phân khoa');
  });
});
