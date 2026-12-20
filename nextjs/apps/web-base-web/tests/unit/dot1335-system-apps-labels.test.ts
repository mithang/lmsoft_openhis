import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1335 — nhãn hỏng 'bản gốc' ở SystemAppsClient (raw-headers-scan mục 2.1).
 * Khóa discriminating theo field thật kề nhãn: header/dt của appId phải là
 * 'Mã ứng dụng'. Merge verify5 (base 63256022c): phía V2.2 dot-1410 đã ẩn
 * authId GUID thô + Host -> 'Địa chỉ máy chủ' ở bản web-base-web, nên assert
 * 'Mã ủy quyền'/selected.authId/Host của dot-1335 được cập nhật theo dot-1410
 * (bản web-base-hosp giữ nguyên dot-1335).
 */
describe('dot-1335 nhãn appId/authId SystemAppsClient', () => {
  const src = readFileSync(join(process.cwd(), 'src/components/SystemAppsClient.tsx'), 'utf8');

  it('không còn nhãn hỏng bản gốc (chỉ còn trong comment dot-1410)', () => {
    expect(src).not.toContain("header: 'bản gốc'");
    expect(src).not.toContain('>bản gốc</dt>');
  });

  it('header cột appId là Mã ứng dụng', () => {
    expect(src).toMatch(/key: 'appId',\s*header: 'Mã ứng dụng',/);
  });

  it('dt kề selected.appId là Mã ứng dụng, authId ẩn (dot-1410)', () => {
    expect(src).toMatch(/>Mã ứng dụng<\/dt>\s*<dd[^>]*>\{selected\.appId\}<\/dd>/);
    expect(src).not.toContain('selected.authId');
    expect(src).not.toContain('Mã ủy quyền');
  });

  it('Mã ứng dụng x3 (comment dot-1410 + header + dt), Host -> Địa chỉ máy chủ', () => {
    expect(src.match(/Mã ứng dụng/g)).toHaveLength(3);
    expect(src).not.toContain('>Host</dt>');
    expect(src).toMatch(/>Địa chỉ máy chủ<\/dt>\s*<dd[^>]*>\{selected\.host/);
  });
});
