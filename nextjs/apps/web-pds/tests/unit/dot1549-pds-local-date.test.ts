import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatLocalDate } from '@/lib/local-date';

/**
 * dot-1549 fix-forward điều kiện verify dot-1518: chung-tu-nhap-xuat
 * dựng qsrj/jsrj bằng new Date(y, m, d) giờ local rồi
 * .toISOString().slice(0, 10) (UTC) nên ở Asia/Saigon jsrj dự định
 * ngày mai thành hôm nay (SQL Czsj < @endTime cắt chứng từ hôm nay),
 * qsrj lùi 1 ngày. Fix: formatLocalDate theo lịch local.
 * Các assert dưới đây độc lập múi giờ máy chạy test: ngày dựng local
 * phải format ra đúng ngày lịch local đó ở mọi TZ (cách cũ sai ở TZ
 * dương, đúng tình cờ ở UTC/TZ âm buổi sáng).
 */
describe('dot-1549 PDS formatLocalDate qsrj/jsrj không lệch múi giờ', () => {
  it('ngày local format đúng ngày lịch local (jsrj ngày mai không lùi thành hôm nay)', () => {
    // Ca tái hiện verify: hôm nay 2026-12-20 -> jsrj dự định 2026-12-21.
    expect(formatLocalDate(new Date(2026, 11, 21))).toBe('2026-12-21');
    expect(formatLocalDate(new Date(2026, 11, 20))).toBe('2026-12-20');
    // qsrj = hôm nay - 2 tháng: 2026-12-20 -> 2026-10-20, không lùi 1 ngày.
    expect(formatLocalDate(new Date(2026, 11 - 2, 20))).toBe('2026-10-20');
  });

  it('tràn tháng/năm và pad 0 đúng', () => {
    // jsrj khi hôm nay 2026-12-31: getDate()+1 tràn sang 2027-01-01.
    expect(formatLocalDate(new Date(2026, 11, 32))).toBe('2027-01-01');
    // qsrj khi hôm nay 2026-01-15: tháng -2 tràn về 2025-11-15.
    expect(formatLocalDate(new Date(2026, 0 - 2, 15))).toBe('2025-11-15');
    expect(formatLocalDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('chung-tu-nhap-xuat dùng formatLocalDate, không còn toISOString cho qsrj/jsrj', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/chung-tu-nhap-xuat/page.tsx'),
      'utf8',
    );
    // dot-1757: import thêm addMonthsClamped (trừ tháng kẹp cuối tháng).
    // dot-2044: jsrj qua hospitalDateOffset (lịch bệnh viện ICT).
    expect(page).toContain("import { addMonthsClamped, formatLocalDate, hospitalDateOffset } from '@/lib/local-date';");
    expect(page).toContain(
      'const qsrj = formatLocalDate(addMonthsClamped(now, -2));',
    );
    expect(page).toContain(
      'const jsrj = hospitalDateOffset(now, 1);',
    );
    expect(page).not.toContain('toISOString');
  });
});
