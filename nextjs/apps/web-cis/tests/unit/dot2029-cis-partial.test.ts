import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2029 Partial A (base V2.2 1d94ff71c): text trùng từ hiển thị
 * ở DoctorAdviceSearch ('Đã thực hiện hiện rỗng') đã sửa.
 */
describe('dot-2029 CIS text trùng từ đã sửa', () => {
  it('DoctorAdviceSearch không còn hiện hiện', () => {
    const s = readFileSync(
      join(process.cwd(), 'src', 'components/DoctorAdviceSearch.tsx'),
      'utf8',
    );
    expect(s).not.toContain('Đã thực hiện hiện rỗng');
    expect(s).toContain('Đã thực hiện hiện đang rỗng thật');
  });
});
