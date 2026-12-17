import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-315 nhãn cấu hình EMR', () => {
  it('không còn mã kỹ thuật trong nhãn hiển thị', () => {
    const client = read('src/components/SysConfigClient.tsx');
    const page = read('src/app/cau-hinh/page.tsx');
    for (const bad of ['(Code)', '(Value)', 'Chỉ sửa Value', 'SysConfigList).']) {
      expect(client).not.toContain(bad);
    }
    expect(page).not.toContain('Chỉ sửa Value');
    expect(client).toContain('Mã cấu hình');
    expect(client).toContain('Giá trị mới');
  });
});
