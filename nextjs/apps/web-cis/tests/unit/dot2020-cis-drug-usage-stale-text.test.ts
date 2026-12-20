import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2020 — trang tra cứu cách dùng thuốc còn ghi đơn thuốc ngoại trú
 * "đang bị chặn vì chưa có API" trong khi /don-thuoc đã có CisWorkspace +
 * CisWriteForm thật (dot-149). Sửa text đúng sự thật, không đổi dữ liệu.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2020 CIS text tra cứu cách dùng thuốc đúng sự thật', () => {
  it('không còn claim đơn thuốc bị chặn, link kê đơn thật giữ', () => {
    const page = src('src/app/tra-cuu-cach-dung-thuoc/page.tsx');
    expect(page).not.toContain('đang bị chặn vì chưa có API');
    expect(page).not.toContain('BLOCKED-JWT/NO-API');
    expect(page).toContain('href="/don-thuoc"');
    const donThuoc = src('src/app/don-thuoc/page.tsx');
    expect(donThuoc).toContain('CisWorkspace');
    expect(donThuoc).toContain('CisWriteForm');
  });
});
