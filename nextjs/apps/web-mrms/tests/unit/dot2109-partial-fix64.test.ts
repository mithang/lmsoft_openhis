import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// dot-2109 (partial-fix64): error/message/detail/data ??/|| trần ở
// MRMS SsoAdminGrids/LoginForm/MrmsParity/ExportButton — trắng chặn
// fallback, object thành '[object Object]'/crash render JSX
// (mẫu dot-2107/2108).
const FILES = ['LoginForm.tsx', 'SsoAdminGrids.tsx', 'MrmsParity.tsx', 'ExportButton.tsx'];
const BARE = /\.(error|message|detail|data)\s*(\?\?|\|\|)/;

describe('dot-2109 mrms error guard (partial-fix64)', () => {
  it('không còn error/message/detail/data ??/|| trần, có guard typeof+trim', () => {
    for (const f of FILES) {
      const s = readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
      expect(s, f).not.toMatch(BARE);
      expect(s, f).toMatch(/typeof [\w?.]+\.(error|message|detail) === 'string' && [\w.]+\.trim\(\)/);
    }
  });
  it('fallback gốc giữ nguyên', () => {
    const read = (f: string) => readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
    expect(read('LoginForm.tsx')).toContain("'Đăng nhập thất bại'");
    expect(read('SsoAdminGrids.tsx')).toContain('Không tải được dữ liệu (HTTP ${r.status})');
    expect(read('MrmsParity.tsx')).toContain("'Thao tác thành công.'");
  });
});
