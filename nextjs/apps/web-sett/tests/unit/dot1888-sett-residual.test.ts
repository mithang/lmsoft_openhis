import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flagLabel } from '@/lib/catalog';
import { opsDashboardToSections } from '@/lib/csv-export';
import { filterDischarged, isDischarged as isDischargedRow } from '@/lib/discharge-list';
import { filterInHosByStatus, inHosStatus } from '@/lib/in-hos-list';
import { isDischarged, summarizeInHos } from '@/lib/ops-dashboard';

/**
 * dot-1888 Sett residual (stacked dot-1878 ddf573fad, base V2.2
 * 544f734ca). Verify dot-1878 report chua co luc commit — khong
 * fix-forward bat buoc nao de ap, ghi ro trong report.
 * Ma trang thai quanh khoang trang / so runtime con sot:
 * 1) discharge-list isDischarged so tho === '3': zybz " 3 " bi loai
 *    khoi danh sach ra vien + loc da xuat vien, trong khi
 *    toDischargeEntry asString da trim thanh "3" va
 *    inHosStatusText/zybzLabel/ops-dashboard deu trim truoc khi so
 *    — cung dong vua "dang nam" o loc vua "da xuat vien" o nhan.
 *    Dong tho tu BFF bffObjectRows, khong lop nao trim zybz truoc.
 * 2) ops-dashboard isDischarged chi nhan chuoi: zybz so 3 runtime
 *    tinh dang nam o summarizeInHos/admin-ops, ban discharge-list
 *    da nhan so 3 tu truoc; csv-export so tho === '3' nen " 3 "/so 3
 *    xuat ma tho trong khi dashboard hien thi da trim.
 * 3) catalog flagLabel so tho '1'/'0': co " 1 "/" 0 " (zxks/zlks/
 *    yjbz tho tu API) roi ve "Ma 1"/"Ma 0" du fallback da trim.
 * Khong dung svcOrganizeId, money/BHYT, select-*, formatCellValue,
 * hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1888 zybz quanh khoang trang / so 3', () => {
  it('discharge-list: " 3 " la da xuat vien, ma la giu nguyen', () => {
    expect(isDischargedRow({ zybz: ' 3 ' })).toBe(true);
    expect(isDischargedRow({ zybz: '3' })).toBe(true);
    expect(isDischargedRow({ zybz: 3 })).toBe(true);
    expect(isDischargedRow({ zybz: ' 1 ' })).toBe(false);
    expect(isDischargedRow({ zybz: '   ' })).toBe(false);
    expect(isDischargedRow({ zybz: ['3'] as never })).toBe(false);
    expect(filterDischarged([{ zyh: '1', zybz: ' 3 ' }, { zyh: '2', zybz: '1' }])).toHaveLength(1);
    expect(inHosStatus({ zybz: ' 3 ' })).toBe('discharged');
    expect(filterInHosByStatus([{ zyh: '1', zybz: ' 3 ' }], 'discharged')).toHaveLength(1);
    expect(filterInHosByStatus([{ zyh: '1', zybz: ' 3 ' }], 'in')).toHaveLength(0);
  });

  it('ops-dashboard + CSV: so 3 va " 3 " deu da xuat vien', () => {
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(isDischarged('1')).toBe(false);
    expect(isDischarged(null)).toBe(false);
    expect(isDischarged(['3'])).toBe(false);
    const s = summarizeInHos([{ zybz: 3 } as never, { zybz: ' 3 ' }, { zybz: '1' }]);
    expect(s.discharged).toBe(2);
    expect(s.currentlyIn).toBe(1);
    const sections = opsDashboardToSections([], [
      { xm: 'A', zyh: '01000', zybz: ' 3 ' },
      { xm: 'B', zyh: '01001', zybz: 3 } as never,
      { xm: 'C', zybz: '1' },
    ]);
    const rows = sections[1].rows;
    expect(rows[0][7]).toBe('Đã xuất viện (mã 3)');
    expect(rows[1][7]).toBe('Đã xuất viện (mã 3)');
    expect(rows[2][7]).toBe('1');
    expect(src('src/lib/csv-export.ts')).not.toContain("r.zybz === '3'");
  });
});

describe('dot-1888 flagLabel trim co 0/1', () => {
  it('" 1 "/" 0 " thanh Co/Khong, ma la/rong giu cu', () => {
    expect(flagLabel(' 1 ')).toBe('Có');
    expect(flagLabel(' 0')).toBe('Không');
    expect(flagLabel('1')).toBe('Có');
    expect(flagLabel(1)).toBe('Có');
    expect(flagLabel(true)).toBe('Có');
    expect(flagLabel(' 2 ')).toBe('Mã 2');
    expect(flagLabel('   ')).toBe('—');
    expect(flagLabel(['1'])).toBe('—');
  });
});
