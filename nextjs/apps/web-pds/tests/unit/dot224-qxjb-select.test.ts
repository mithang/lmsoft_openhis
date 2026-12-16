import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-224: qxjb gốc là select 0/1/2 (varchar(2)), không phải text tự do. */
describe('dot-224 cấp quyền kháng sinh', () => {
  it('qxjb là select bắt buộc 0/1/2 mặc định 0', () => {
    const t = readFileSync(join(process.cwd(), 'src/app/khang-sinh/page.tsx'), 'utf8');
    expect(t).toContain("name: 'qxjb', label: 'Cấp quyền', type: 'select', required: true, defaultValue: '0'");
    for (const v of ['0', '1', '2']) expect(t).toContain(`value: '${v}'`);
    expect(t).not.toContain("label: 'Mã cấp quyền'");
  });
});
