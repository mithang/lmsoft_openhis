import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// dot-2110 (partial-fix65): LoginForm SSO error ?? trần — chuỗi trắng
// chặn fallback, object thành '[object Object]' (mẫu dot-2109).

function srcFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? srcFiles(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}
const BARE = /\.(error|message|detail|msg|sub_msg)\s*(\?\?|\|\|)/;

describe('dot-2110 sso error guard (partial-fix65)', () => {
  it('toàn src không còn error/message/detail/msg/sub_msg ??/|| trần', () => {
    for (const f of srcFiles(join(process.cwd(), 'src'))) {
      const s = readFileSync(f, 'utf8');
      for (const line of s.split('\n')) {
        if (BARE.test(line)) expect(line, f).toContain('typeof');
      }
    }
  });
  it('LoginForm guard typeof+trim, fallback giữ nguyên', () => {
    const s = readFileSync(join(process.cwd(), 'src/components/LoginForm.tsx'), 'utf8');
    expect(s).toContain("typeof json.error === 'string' && json.error.trim()");
    expect(s).toContain("'Đăng nhập thất bại'");
  });
});
