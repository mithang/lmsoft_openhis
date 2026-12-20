import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { arrangeDateFilterDefaults, hospitalToday } from '@/lib/or-date-defaults';

/**
 * dot-2044 partial-fix11: dashboard OR tra ca "hôm nay" bằng getter
 * local trên server UTC -> hôm qua lúc 00:00-06:59 ICT; bảng lịch sắp
 * xếp cắt 5 ca im lặng không báo tổng. Mốc: 2026-12-31T17:30Z =
 * 2027-01-01 00:30 ICT.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const newYearIct = new Date('2026-12-31T17:30:00Z');

describe('dot-2044 OR ngày ICT + báo cắt 5 ca', () => {
  it('hospitalToday/arrange defaults theo lịch bệnh viện', () => {
    expect(hospitalToday(newYearIct)).toBe('2027-01-01');
    expect(arrangeDateFilterDefaults(newYearIct)).toEqual({
      ksrq: '2027-01-01',
      jsrq: '2027-02-01',
    });
    // 2026-01-31 00:30 ICT: jsrq kẹp 28/02 như AddMonths gốc.
    expect(arrangeDateFilterDefaults(new Date('2026-01-30T17:30:00Z')).jsrq).toBe(
      '2026-02-28',
    );
  });

  it('dashboard dùng hospitalToday + thông báo tổng khi cắt 5 ca', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain('const todayStr = hospitalToday();');
    expect(page).not.toContain('today.getFullYear()');
    expect(page).toContain('Hiển thị 5 ca đầu trên tổng {arrangeGrid.rows.length} ca đã tải');
  });
});
