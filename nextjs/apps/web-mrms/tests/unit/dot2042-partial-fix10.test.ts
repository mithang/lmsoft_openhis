import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2042 partial-fix10: lưới parity MRMS cột tự động cắt slice(0, 8)
// im lặng — cột thứ 9 trở đi mất không dấu vết (OR đã sửa dot-2040,
// Herp bỏ cắt dot-1686). Nay ghi rõ tổng cột khi autoKeys > 8 và không
// có cột tường minh; chi tiết dòng đã chọn vẫn xem đủ.
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('dot-2042 MRMS partial fix', () => {
  it('MrmsParity ghi rõ 8 cột đầu trên tổng autoKeys khi cắt cột tự động', () => {
    const text = read('src/components/MrmsParity.tsx');
    expect(text).toContain('autoKeys.slice(0, 8)');
    expect(text).toContain('!props.columns?.length && autoKeys.length > 8');
    expect(text).toContain('Hiển thị 8 cột đầu trên tổng {autoKeys.length} cột dữ liệu gốc');
  });
});
