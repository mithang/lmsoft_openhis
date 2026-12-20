import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDischarged, summarizeInHos } from '@/lib/ops-dashboard';

/**
 * dot-1901 Sett residual (stacked dot-1895 63a868e68, base V2.2
 * 544f734ca). Fix-forward bat buoc verify dot-1888 CONDITIONAL PASS
 * (dot-1888-verify-report.md, chua co luc dot-1895 commit nen chua
 * dong): 2 diem cung lop zybz cua chinh dot-1888 con sot —
 * 1) dot1575-sett-residual.test.ts:217 khoa false cho so 3 stale,
 *    nguoc dot1888 test khoa true (suite do tinh chac chan)
 *    -> sua thanh true, bo as never (type nay unknown).
 * 2) OpsDashboard.tsx:492 nhan dong van so chuoi thuan
 *    typeof r.zybz==='string' && trim==='3': dong zybz so 3 (schema
 *    loose giu nguyen so) duoc summarizeInHos dem da xuat vien va
 *    CSV xuat "Da xuat vien (ma 3)" nhung nhan cung trang hien
 *    "Trang thai ma 3" -> dung chung isDischarged(r.zybz).
 * Rationale trung thuc: rows OpsDashboard la dong tho bffObjectRows,
 * khong lop nao chuan hoa zybz truoc render (khac InHosList/
 * ShiftHandoverBoard: entries qua toDischargeEntry asString da trim/
 * so->chuoi nen so tho e.zybz==='3' o do an toan, khong phai sot).
 * Giu nguyen dashboard yplx loc local dot-1895. Khong dung
 * svcOrganizeId, money/BHYT, select-*, formatCellValue, hosp-api.
 * Verify dot-1895 report: chua co luc commit.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1901 fix-forward verify-1888: nhan OpsDashboard zybz so 3', () => {
  it('isDischarged nhat quan nhan/dem: so 3 va " 3 " deu da xuat vien', () => {
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(isDischarged('3')).toBe(true);
    expect(isDischarged(1)).toBe(false);
    expect(isDischarged(' 1 ')).toBe(false);
    expect(isDischarged('03')).toBe(false);
    expect(isDischarged(null)).toBe(false);
    expect(isDischarged(undefined)).toBe(false);
    expect(isDischarged(['3'])).toBe(false);
    expect(isDischarged(true)).toBe(false);
    const s = summarizeInHos([{ zybz: 3 } as never, { zybz: ' 3 ' }, { zybz: '1' }]);
    expect(s.discharged).toBe(2);
    expect(s.currentlyIn).toBe(1);
  });

  it('literal lock: OpsDashboard dung isDischarged(r.zybz), khong so chuoi thuan', () => {
    const ops = src('src/components/OpsDashboard.tsx');
    expect(ops).toContain('isDischarged(r.zybz)');
    expect(ops).not.toContain("typeof r.zybz === 'string' && r.zybz.trim() === '3'");
    // import tu ops-dashboard (cung nguon summarizeInHos/CSV)
    expect(ops).toContain('isDischarged,');
  });

  it('literal lock: assertion stale dot1575 da sua, dashboard yplx dot-1895 giu nguyen', () => {
    const dot1575 = src('tests/unit/dot1575-sett-residual.test.ts');
    expect(dot1575).toContain('expect(isDischarged(3)).toBe(true);');
    expect(dot1575).not.toContain('isDischarged(3 as never)).toBe(false)');
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
  });
});
