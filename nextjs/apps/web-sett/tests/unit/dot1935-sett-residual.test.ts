import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sortDepartments } from '@/lib/catalog';
import { groupDeptWaiting } from '@/lib/dept-waiting';
import { buildQueueTicket } from '@/lib/kiosk';
import { formatStatementValue } from '@/lib/itemized-statement';
import { formatTextValue } from '@/lib/money';
import { isDischarged } from '@/lib/ops-dashboard';
import { deptLabel } from '@/lib/queue-board';

/**
 * dot-1935 Sett residual (stacked dot-1930 3b084f9c8, base V2.2
 * 544f734ca). Verify dot-1930 PASS tinh, khong fix-forward (xuat
 * hien truoc commit, da doc).
 * Ra residual sap-xep/dedupe/race-seq/render dong tho con lai sau
 * dot-1930. Chi 2 noi chung minh duoc upstream chua trim/guard:
 * 1) sortDepartments (catalog.ts): code/name qua DepartmentSchema
 *    optStr khong transform, key sap xep tho lam " KS02 " xep truoc
 *    "KS01" (localeCompare coi dau cach truoc chu), hoa ma thi ten
 *    dem cung sai thu tu — lech activeDepartments (nonEmpty trim)
 *    va UsersClient (bffKeyText trim) da trim truoc khi sort.
 * 2) groupDeptWaiting (dept-waiting.ts): earliestGhsj giu ghsj dong
 *    tho dem CHAR trong object tra ve, lech summarizeOpd
 *    (ops-dashboard) da trim raw cung khai niem; render qua
 *    formatDateTimeVi chi che dem, object trung gian van dem.
 * Trim tai goc ca hai; gia tri dong/moc thoi gian khong doi,
 * blank/object/bool/Infinity sentinel cu giu.
 * Khong sua: dedupeRows JSON tho (dong khac dem la dong khac ban
 * ghi, khong tu gop), race seq (DrugUsageDictionary allSettled
 * else khong co await giua isLatest check va set state nen an
 * toan), sort/dedupe anh em upstream da trim (activeDepartments,
 * distinctDoctors, groupQueueByDept/groupDeskByDept deptLabel,
 * countBy, paymentObjectGroups nonEmpty, appointmentKeyOf
 * asString, compareQueueByQueno/Ghsj, partitionBookRecords
 * outDateOf), bffErrorText/bffNoteText (caller token hosp-api —
 * quyet rieng), CSV text tho Excel, cell formatCellValue i18n,
 * snapshot feeGroups (gop nhom cham tong tien).
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901, trim
 * users dot-1905, formatTextValue dot-1909, KioskLookup dot-1915,
 * helper dot-1920, phieu/luot-goi dot-1930. Khong dung
 * svcOrganizeId, money/BHYT, select-*, formatCellValue i18n,
 * hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1935 sortDepartments + earliestGhsj dong tho trim dem quanh', () => {
  it('sortDepartments: ma/ten dem xep dung thu tu, dong giu nguyen, sentinel nhu cu', () => {
    const rows = [
      { code: ' KS02 ', name: 'Khoa Ngoai' },
      { code: 'KS01', name: 'Khoa Noi' },
      { code: 'KS10', name: 'Khoa Mat' },
      { code: ' KS01', name: ' An ' },
      { code: 'KS01 ', name: 'Binh' },
    ] as never[];
    const sorted = sortDepartments(rows);
    // Ma da trim: KS01 (hoa -> ten An < Binh < Khoa Noi) < KS02 < KS10;
    // truoc sua " KS02 " dung truoc "KS01" khong dem.
    expect(sorted.map((r) => r.name)).toEqual([' An ', 'Binh', 'Khoa Noi', 'Khoa Ngoai', 'Khoa Mat']);
    // Gia tri dong khong bi sua, mang goc khong doi.
    expect(sorted[0]?.code).toBe(' KS01');
    expect((rows[0] as { code: string }).code).toBe(' KS02 ');
    // Blank/object -> khoa '' xep truoc nhu dot-1590; so huu han giu.
    expect(
      sortDepartments([{ code: 'KS01' }, { code: '   ' }, { code: {} }] as never[]).map((r) =>
        String(r.code),
      ),
    ).toEqual(['   ', '[object Object]', 'KS01']);
    expect(sortDepartments([{ code: 'B' }, { code: 'A' }] as never[]).map((r) => r.code)).toEqual([
      'A',
      'B',
    ]);
  });

  it('groupDeptWaiting: earliestGhsj trim dem, moc som nhat va null nhu cu', () => {
    const rows = [
      { ksmc: 'Khoa Noi', ghsj: ' 2024-10-12 17:30:00 ' },
      { ksmc: ' Khoa Noi ', ghsj: ' 2024-10-12 17:08:11 ' },
      { ksmc: 'Khoa Mat', ghsj: 'khong-phai-gio' },
    ] as never[];
    const depts = groupDeptWaiting(rows);
    expect(depts.find((d) => d.dept === 'Khoa Noi')?.earliestGhsj).toBe('2024-10-12 17:08:11');
    expect(depts.find((d) => d.dept === 'Khoa Mat')?.earliestGhsj).toBeNull();
    expect(src('src/lib/dept-waiting.ts')).toContain('(r.ghsj as string).trim()');
    expect(src('src/lib/catalog.ts')).toContain("typeof v === 'string' ? v.trim() :");
  });

  it('giu dot-1895/1901/1905/1909/1915/1920/1930', () => {
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(src('src/lib/users.ts')).toContain('r.departmentCode.trim().toLowerCase() === want');
    expect(src('src/lib/users.ts')).toContain('r.account.trim().toLowerCase() === want');
    expect(formatTextValue(' 1 ')).toBe('1');
    expect(src('src/components/KioskLookup.tsx')).toContain('{deptLabel(r.ksmc)}');
    expect(deptLabel('   ')).toBe('Chưa phân khoa');
    expect(formatStatementValue('  Khoa Noi  ')).toBe('Khoa Noi');
    expect(buildQueueTicket({ queno: 3, ksmc: '  Khoa Noi  ', code: '10000' }).ksmc).toBe(
      'Khoa Noi',
    );
    expect(src('src/components/QueueBoard.tsx')).toContain("v.trim() !== '' ? v.trim() :");
  });
});
