import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2034: lib cầu nối dot-136 (chon-nguoi-dung) chết 0 importer — trang
// /quan-tri/nguoi-dung/chon đã cây chọn người dùng thật dot-142
// (UserSelectorClient/GetSysUserSelectorTree), hằng số cầu nối cũ ghi
// "cây chưa tải được vì thiếu dữ liệu mẫu" sai trạng thái + test duy nhất
// của nó đã gỡ.
describe('dot-2034 web-sso partial fix4', () => {
  it('lib cầu nối chết đã gỡ, trang chọn người dùng thật giữ nguyên', () => {
    expect(existsSync(join(process.cwd(), 'src/lib/chon-nguoi-dung.ts'))).toBe(false);
    const page = readFileSync(
      join(process.cwd(), 'src/app/quan-tri/nguoi-dung/chon/page.tsx'),
      'utf-8',
    );
    expect(page).toContain('UserSelectorClient');
    expect(page).not.toContain('chon-nguoi-dung');
  });
});
