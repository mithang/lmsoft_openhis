import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-452: FilterIP cột Mã trống dù API trả Id.
 * Grid FilterIP_GetGridJson trả dictionary key 'Id' nguyên văn (cùng F_Type...),
 * còn FilterIP_SubmitForm trả anonymous { Id } bị AddNewtonsoftJson mặc định
 * camelCase thành 'id'. SettParityPanel đọc row[key] đúng case nên cột Mã của
 * section submit phải dùng key 'id', grid dùng key 'Id'.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-452 FilterIP cột Mã', () => {
  it('grid Lọc IP hiển thị cột Mã từ key Id của API', () => {
    const t = read('src/app/bao-mat/page.tsx');
    expect(t).toContain(
      "columns: [{ key: 'Id', label: 'Mã' }, { key: 'F_Type', label: 'Loại' }",
    );
    expect(t).toContain("rowKey: 'Id'");
  });

  it('kết quả Thêm dải IP đọc key id (camelCase) cho cột Mã', () => {
    const t = read('src/app/bao-mat/page.tsx');
    expect(t).toContain("columns: [{ key: 'id', label: 'Mã' }], submitLabel: 'Thêm dải IP'");
    expect(t).not.toContain("columns: [{ key: 'Id', label: 'Mã' }], submitLabel");
  });
});
