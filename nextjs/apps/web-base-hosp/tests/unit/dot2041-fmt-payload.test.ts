import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2041: fmt() trước cắt 80 ký tự + '…' nhưng lại phục vụ
// payload/identity (editingId/keyValue/param rowAction/ypId-ypCode
// ủy quyền/key dòng) — id/mã >80 gửi đi chắc chắn không khớp
// backend. Bỏ cắt: giá trị nguyên văn (vẫn trim dot-1950); ô lưới
// hiển thị dùng formatCellValue riêng nên không đổi hiển thị bảng.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2041 web-base-hosp fmt không cắt payload', () => {
  it('fmt không slice(0, 80), trả nguyên văn đã trim', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).not.toContain('slice(0, 80)');
    expect(s).toContain('const s = String(v).trim();');
  });

  it('đường payload vẫn qua fmt', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).toContain("payload[param] = src.startsWith('=') ? src.slice(1) : row ? fmt(row[src] ?? '') : '';");
    expect(s).toContain('{ keyValue: id, entity: { [idField]: id } }');
    expect(s).toContain('ypCode: fmt(row.ypCode ?? \'\'),');
  });
});
