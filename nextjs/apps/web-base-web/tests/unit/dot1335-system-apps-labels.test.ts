import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1335 — nhãn hỏng 'bản gốc' ở SystemAppsClient (raw-headers-scan mục 2.1).
 * Khóa discriminating theo field thật kề nhãn: header/dt của appId phải là
 * 'Mã ứng dụng', dt của authId phải là 'Mã ủy quyền' (đổi chéo 2 nhãn là đỏ).
 */
describe('dot-1335 nhãn appId/authId SystemAppsClient', () => {
  const src = readFileSync(join(process.cwd(), 'src/components/SystemAppsClient.tsx'), 'utf8');

  it('không còn nhãn hỏng bản gốc', () => {
    expect(src).not.toContain('bản gốc');
  });

  it('header cột appId là Mã ứng dụng', () => {
    expect(src).toMatch(/key: 'appId',\s*header: 'Mã ứng dụng',/);
  });

  it('dt kề selected.appId là Mã ứng dụng, dt kề selected.authId là Mã ủy quyền', () => {
    expect(src).toMatch(/>Mã ứng dụng<\/dt>\s*<dd[^>]*>\{selected\.appId\}<\/dd>/);
    expect(src).toMatch(/>Mã ủy quyền<\/dt>\s*<dd[^>]*>\{selected\.authId/);
  });

  it('đúng 2 Mã ứng dụng (header+dt) và 1 Mã ủy quyền, Host giữ nguyên', () => {
    expect(src.match(/Mã ứng dụng/g)).toHaveLength(2);
    expect(src.match(/Mã ủy quyền/g)).toHaveLength(1);
    expect(src).toMatch(/>Host<\/dt>\s*<dd[^>]*>\{selected\.host/);
  });
});
