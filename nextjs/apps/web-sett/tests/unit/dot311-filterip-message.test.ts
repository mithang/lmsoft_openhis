import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('dot-311 thông báo lọc IP tiếng Việt', () => {
  it('ParityService không còn CRUD/middleware trong thông báo hiển thị', () => {
    const src = readFileSync(
      join(process.cwd(), '..', '..', '..', 'Newtouch.HIS.Sett', 'Newtouch.Sett.API', 'Services', 'ParityService.cs'),
      'utf8',
    );
    expect(src).toContain('Đã thêm dải IP lọc (chỉ quản lý danh mục, chưa có lớp trung gian đọc)');
    expect(src).toContain('Đã cập nhật dải IP lọc (chỉ quản lý danh mục, chưa có lớp trung gian đọc)');
    expect(src).not.toContain('chỉ CRUD danh mục, chưa có middleware đọc');
  });
});
