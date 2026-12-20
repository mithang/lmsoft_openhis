import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2098 partial-fix53: HangMucClient Score/Px còn Number()
 * trần — echo "0x10"->16 qua thành điểm/thứ tự giả. Nay chỉ
 * thập phân thuần (1e2=100 ô type=number giữ như SSO dot-2094).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2098 mrqc hang-muc number guard', () => {
  it('client chặn hex/binary trước Number(), giữ câu lỗi cũ', () => {
    const client = read('src/components/HangMucClient.tsx');
    expect(client).toContain('dot-2098');
    expect(client).toMatch(/badNum[\s\S]*?\\d\+\(\\\.\\d\*\)\?/);
    expect(client).toContain('phải là số không âm');
    expect(client).toContain("setError('Trường Thứ tự hiển thị phải là số nguyên không âm')");
  });
});
