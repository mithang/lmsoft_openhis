import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-438 kiểm tra biểu mẫu OR mẫu phí', () => {
  it('kffw chỉ nhận phạm vi gốc 0/1/2 qua select, không còn ô số tự do', () => {
    const s = read('web-or/src/app/mau-phi/Client.tsx');
    expect(s).toContain("name: 'kffw', label: 'Phạm vi', type: 'select', defaultValue: '0'");
    expect(s).toContain("{ value: '0', label: 'Toàn viện' }");
    expect(s).toContain("{ value: '1', label: 'Khoa' }");
    expect(s).toContain("{ value: '2', label: 'Cá nhân' }");
    expect(s).not.toContain("name: 'kffw', label: 'Phạm vi (0 toàn viện, 1 khoa, 2 cá nhân)', type: 'number'");
    // Payload giữ nguyên khóa/giá trị số như trước.
    expect(s).toContain('kffw: Number(v.kffw || 0)');
  });
});
