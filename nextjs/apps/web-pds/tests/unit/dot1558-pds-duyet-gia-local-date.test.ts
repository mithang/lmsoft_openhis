import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatLocalDate } from '@/lib/local-date';

/**
 * dot-1558 residual sau dot-1549: duyet-gia mặc định zxsj (thời gian
 * hiệu lực điều chỉnh giá) bằng
 * `new Date(Date.now() + 86400000).toISOString().slice(0, 10)` — ngày
 * UTC của thời điểm +24h. Gốc PriceAdjustmentRequest.cshtml đặt
 * `value="@DateTime.Now.AddDays(1).ToString("dd/MM/yyyy")"` kèm
 * WdatePicker minDate ngày mai, tức ngày mai theo lịch local.
 * Ở Asia/Saigon (+07) lúc 00:00-06:59 local, ngày UTC của +24h vẫn
 * là hôm nay local nên mặc định lùi 1 ngày thành hôm nay (00:00 đã
 * qua), trái minDate gốc. Fix như dot-1549: dựng ngày mai bằng
 * new Date(y, m, d + 1) giờ local + formatLocalDate.
 * Assert dưới độc lập múi giờ máy chạy test: ngày dựng local phải
 * format ra đúng ngày lịch local đó ở mọi TZ.
 */
describe('dot-1558 PDS duyet-gia zxsj mặc định ngày mai local', () => {
  it('ngày mai local format đúng, tràn tháng/năm và pad 0', () => {
    const tomorrowOf = (y: number, m: number, d: number) =>
      formatLocalDate(new Date(y, m, d + 1));
    // Ca tái hiện: hôm nay local 2026-12-20 -> zxsj mặc định 2026-12-21,
    // không lùi thành 2026-12-20 như cách UTC lúc sáng sớm Asia/Saigon.
    expect(tomorrowOf(2026, 11, 20)).toBe('2026-12-21');
    expect(tomorrowOf(2026, 11, 31)).toBe('2027-01-01');
    expect(tomorrowOf(2026, 0, 31)).toBe('2026-02-01');
    // Năm nhuận: 2028-02-28 -> 2028-02-29; năm thường -> 2026-03-01.
    expect(tomorrowOf(2028, 1, 28)).toBe('2028-02-29');
    expect(tomorrowOf(2026, 1, 28)).toBe('2026-03-01');
    expect(tomorrowOf(2026, 0, 4)).toBe('2026-01-05');
  });

  it('duyet-gia dùng formatLocalDate, không còn Date.now()+86400000/toISOString', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/duyet-gia/page.tsx'),
      'utf8',
    );
    expect(page).toContain("import { formatLocalDate } from '@/lib/local-date';");
    expect(page).toContain(
      'const tomorrow = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));',
    );
    expect(page).toContain("defaultValue: tomorrow");
    expect(page).not.toContain('86400000');
    expect(page).not.toContain('toISOString');
  });
});
