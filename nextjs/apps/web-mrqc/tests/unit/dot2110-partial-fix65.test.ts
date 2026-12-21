import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// dot-2110 (partial-fix65): error/message ??/|| trần còn lại ở MRQC —
// chuỗi trắng chặn fallback thật, object thành '[object Object]'
// (mẫu dot-2109). Chỉ chuỗi không trắng mới là lỗi/thông điệp thật.

function srcFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? srcFiles(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}
const BARE = /\.(error|message|detail|msg|sub_msg)\s*(\?\?|\|\|)/;

describe('dot-2110 mrqc error guard (partial-fix65)', () => {
  it('toàn src không còn error/message/detail/msg/sub_msg ??/|| trần', () => {
    for (const f of srcFiles(join(process.cwd(), 'src'))) {
      const s = readFileSync(f, 'utf8');
      for (const line of s.split('\n')) {
        if (BARE.test(line)) expect(line, f).toContain('typeof');
      }
    }
  });
  it('guard typeof+trim + fallback gốc giữ nguyên', () => {
    const read = (f: string) => readFileSync(join(process.cwd(), 'src', f), 'utf8');
    expect(read('components/LoginForm.tsx')).toContain("'Đăng nhập thất bại'");
    expect(read('components/SysConfigClient.tsx')).toContain("'Đã cập nhật cấu hình hệ thống'");
    expect(read('components/TinNhanClient.tsx')).toContain("'Gửi tin nhắn kiểm soát chất lượng thành công'");
    expect(read('components/HangMucTypes.tsx')).toContain("typeof error === 'string'");
  });
});
