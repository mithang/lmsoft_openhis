import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2041: fmt() trước cắt 80 ký tự + '…' nhưng lại phục vụ
// payload (param/nested rowAction, detailParam, prefill prompt) —
// id/mã/chứng từ >80 gửi đi chắc chắn không khớp backend, prefill
// bị cắt sẽ gửi giá trị sai khi xác nhận. Bỏ cắt: giá trị nguyên
// văn; ô lưới hiển thị dùng formatCellValue riêng.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2041 web-herp fmt không cắt payload', () => {
  it('fmt không slice(0, 80), trả nguyên văn', () => {
    const s = read('src/components/HerpViews.tsx');
    expect(s).not.toContain('slice(0, 80)');
    expect(s).toContain('const s = String(v);');
  });

  it('đường payload vẫn qua fmt', () => {
    const s = read('src/components/HerpViews.tsx');
    expect(s).toContain("const raw = src.startsWith('=') ? src.slice(1) : row ? fmt(row[src] ?? '') : '';");
    expect(s).toContain('const detailParams: Record<string, string> = { [param]: fmt(row[idField] ?? row[param] ?? \'\') };');
  });
});
