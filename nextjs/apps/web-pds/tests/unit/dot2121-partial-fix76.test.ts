import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2121 (partial-fix76): ParityPanel validate bằng v.trim()
// nhưng entity dùng v trần — echo khoảng trắng (prefill
// scalarFormText, vd px int? trống ở kho-duoc/quay-thuoc/tu-dien)
// qua rồi Number(' ')=0 ghi thứ tự 0 giả thay null; text toàn
// khoảng trắng gửi ' ' thay null.
describe('dot-2121 pds ParityPanel whitespace entity (partial-fix76)', () => {
  it('entity số dùng bản trim, whitespace -> null, text thật giữ đệm', () => {
    const panel = read('src/components/ParityPanel.tsx');
    expect(panel).toContain("v.trim() === '' ? null : Number(v.trim())");
    expect(panel).toContain("v.trim() === '' ? null : v");
    expect(panel).not.toContain("v === '' ? null : Number(v)");
  });
});
