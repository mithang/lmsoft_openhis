import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2041: fmt() trước cắt 80 ký tự + '…' nhưng là nền của
// rowIdentity (editingId/keyValue/param rowAction/key dòng) —
// id/mã >80 gửi đi chắc chắn không khớp backend. Bỏ cắt: giá trị
// nguyên văn; ô lưới hiển thị dùng formatCellValue riêng.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2041 web-base-web fmt không cắt payload', () => {
  it('fmt không slice(0, 80), trả nguyên văn', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).not.toContain('slice(0, 80)');
    // dot-2054 supersede: fmt qua identityText (rác -> '—'),
    // vẫn không cắt 80, id thật nguyên văn sau trim đệm.
    expect(s).toContain("return identityText(v) || '—';");
  });

  it('đường payload vẫn qua rowIdentity/fmt', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).toContain('const s = fmt(v).trim();');
    expect(s).toContain("payload[param] = src.startsWith('=') ? src.slice(1) : row ? rowIdentity(row[src]) : '';");
    expect(s).toContain('{ keyValue: id, entity: { [idField]: id } }');
  });
});
