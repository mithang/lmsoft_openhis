import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('dot-2030 EMR text tĩnh cũ', () => {
  it('empty y lệnh không khẳng định số dòng dữ liệu mẫu', () => {
    const src = readFileSync('src/components/DoctorAdviceView.tsx', 'utf8');
    expect(src).not.toContain('dữ liệu mẫu có 4 dòng');
    expect(src).toContain('Kiểm');
  });
});
