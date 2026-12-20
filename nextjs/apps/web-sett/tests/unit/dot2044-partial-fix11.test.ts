import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2044 partial-fix11: bieu-do mặc định năm/tháng bằng getter local
 * trên server UTC -> lùi 1 tháng (giao thừa lùi cả năm) sáng ngày 01
 * 00:00-06:59 ICT. Nay qua Intl Asia/Ho_Chi_Minh.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2044 Sett bieu-do năm/tháng ICT', () => {
  it('page dùng Intl ICT, không getter local', () => {
    const page = read('src/app/bieu-do/page.tsx');
    expect(page).toContain("timeZone: 'Asia/Ho_Chi_Minh'");
    expect(page).toContain('defaultValue: nowParts.year');
    expect(page).toContain('defaultValue: nowParts.month');
    expect(page).not.toContain('now.getFullYear()');
    expect(page).not.toContain('now.getMonth()');
  });
});
