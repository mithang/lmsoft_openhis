import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addMonthsClamped,
  formatLocalDate,
  hospitalDateOffset,
  hospitalMonthStart,
} from '@/lib/local-date';

/**
 * dot-2044 partial-fix11: ngày mặc định PDS theo lịch bệnh viện ICT.
 * Getter local trên server UTC lùi 1 ngày lúc 00:00-06:59 ICT (giao
 * thừa lùi cả năm/tháng). Mốc thử: 2026-12-31T17:30Z = 2027-01-01
 * 00:30 ICT.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const newYearIct = new Date('2026-12-31T17:30:00Z');

describe('dot-2044 PDS ngày bệnh viện ICT', () => {
  it('hôm nay/ngày mai/-31/đầu tháng không lùi ngày sáng sớm ICT', () => {
    expect(formatLocalDate(newYearIct)).toBe('2027-01-01');
    expect(hospitalDateOffset(newYearIct, 1)).toBe('2027-01-02');
    expect(hospitalDateOffset(newYearIct, -31)).toBe('2026-12-01');
    expect(hospitalMonthStart(newYearIct)).toBe('2027-01-01');
  });

  it('addMonthsClamped mốc ICT + kẹp cuối tháng', () => {
    // 2026-03-31 00:30 ICT = 2026-03-30T17:30Z; -1 tháng -> 28/02.
    expect(formatLocalDate(addMonthsClamped(new Date('2026-03-30T17:30:00Z'), -1))).toBe(
      '2026-02-28',
    );
    expect(formatLocalDate(addMonthsClamped(newYearIct, -2))).toBe('2026-11-01');
  });

  it('5 trang suy ngày qua helper ICT, không getter local', () => {
    for (const rel of [
      'src/app/cap-phat-khoa/page.tsx',
      'src/app/chuyen-kho/page.tsx',
      'src/app/chung-tu-nhap-xuat/page.tsx',
      'src/app/duyet-gia/page.tsx',
      'src/app/duyet-mua-thuoc/page.tsx',
    ]) {
      const page = read(rel);
      expect(page).not.toContain('now.getFullYear()');
      expect(page).not.toContain('now.getMonth()');
      expect(page).not.toContain('now.getDate()');
    }
    expect(read('src/app/duyet-mua-thuoc/page.tsx')).toContain(
      'const kssj = hospitalMonthStart(now);',
    );
  });
});
