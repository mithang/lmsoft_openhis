import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatTextValue } from '@/lib/money';
import { isDischarged } from '@/lib/ops-dashboard';
import { deptLabel } from '@/lib/queue-board';

/**
 * dot-1915 Sett residual (stacked dot-1909 871b96327, base V2.2
 * 544f734ca). Verify dot-1909 PASS tinh, khong fix-forward (xuat hien
 * truoc commit, da doc).
 * KioskLookup render dong registration tho cast thang (bffObjectRows,
 * khong lop trim upstream) nhung hien thang r.ksmc/r.ysxm/r.mzh:
 * ksmc toan khoang trang khong roi ve 'Chua phan khoa' (?? chi bat
 * null/undefined), ysxm '   ' truthy hien ' · BS    ', mzh dem trang
 * hien thua, ksmc/ysxm object runtime crash render. Anh em cung
 * QueueRow da dung deptLabel/formatTextValue (CashierDesk/QueueBoard,
 * trim dot-1909) — ap cung mau tai KioskLookup. visitChoices
 * v.ksmc/v.mzh qua mergeVisitTimeline asString da trim upstream nen
 * khong sua; phieu in QueueTicketButton da formatTextValue.
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901, trim
 * users dot-1905, formatTextValue trim dot-1909. Khong dung
 * svcOrganizeId, money/BHYT engine, select-*, formatCellValue i18n,
 * hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1915 KioskLookup hien khoa/BS/mzh qua nhan da trim', () => {
  it('ksmc dem trang/blank -> ten trim hoac Chua phan khoa', () => {
    expect(deptLabel('  Khoa Noi  ')).toBe('Khoa Noi');
    expect(deptLabel('   ')).toBe('Chưa phân khoa');
    expect(deptLabel(null)).toBe('Chưa phân khoa');
    expect(deptLabel({} as never)).toBe('Chưa phân khoa');
  });

  it('ysxm/mzh dem trang trim, blank/runtime la an nhu CashierDesk', () => {
    expect(formatTextValue('  BS An ')).toBe('BS An');
    expect(formatTextValue(' 2410120860003 ')).toBe('2410120860003');
    for (const v of [null, undefined, '', '   ', {}, []]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('literal lock KioskLookup + giu dot-1895/1901/1905/1909', () => {
    const kiosk = src('src/components/KioskLookup.tsx');
    expect(kiosk).toContain('{deptLabel(r.ksmc)}');
    expect(kiosk).toContain("formatTextValue(r.ysxm) !== '—' ? ` · BS ${formatTextValue(r.ysxm)}` : ''");
    expect(kiosk).toContain("formatTextValue(r.mzh) !== '—' ? ` · Số khám: ${formatTextValue(r.mzh)}` : ''");
    expect(kiosk).not.toContain("{r.ksmc ?? 'Chưa phân khoa'}");
    expect(kiosk).not.toContain('` · BS ${r.ysxm}`');
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(src('src/lib/users.ts')).toContain('r.departmentCode.trim().toLowerCase() === want');
    expect(src('src/lib/users.ts')).toContain('r.account.trim().toLowerCase() === want');
    expect(formatTextValue(' 1 ')).toBe('1');
  });
});
