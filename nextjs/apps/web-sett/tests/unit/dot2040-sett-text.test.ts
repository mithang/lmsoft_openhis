import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2040: text hư "vai trò nào ." (khoảng trắng trước dấu chấm) ở
// trang chi tiết người dùng Sett — quét space-before-punct toàn portal,
// chỉ 1 chỗ này.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2040 web-sett text fix', () => {
  it('câu chưa gán vai trò không còn khoảng trắng trước dấu chấm', () => {
    const s = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(s).toContain('Người dùng này chưa được gán vai trò nào.</span>');
    expect(s).not.toContain('vai trò nào .');
  });
});
