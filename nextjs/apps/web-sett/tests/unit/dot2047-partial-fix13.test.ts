import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 Sett', () => {
  it('gio/ngay hien thi theo Asia/Ho_Chi_Minh, khong theo TZ may', () => {
    for (const f of ['QueueBoard', 'DeptWaitingBoard', 'CashierDesk', 'PrintButton', 'OpsDashboard', 'AdminOpsDashboard']) {
      const s = read(`src/components/${f}.tsx`);
      expect(s, f).toContain("timeZone: 'Asia/Ho_Chi_Minh'");
      expect(s, f).not.toMatch(/toLocale(Time|Date)?String\('vi-VN'(, \{ hour12: false \})?\)/);
    }
  });
  it('placeholder dung … thay ...', () => {
    expect(read('src/app/page.tsx')).toContain('mã tra nhanh…"');
    expect(read('src/components/QueueBoard.tsx')).toContain('2410120860003…"');
    expect(read('src/components/CashierDesk.tsx')).toContain('2410120860003…"');
  });
});
