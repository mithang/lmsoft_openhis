import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { errorText } from '@/lib/text-normalize';

// dot-2108 (partial-fix63): roles error ''/trắng/object chặn fallback HTTP.
describe('dot-2108 cis roles error guard (partial-fix63)', () => {
  it('errorText: trắng/rỗng lùi fallback, lỗi thật giữ (trim đệm)', () => {
    expect(errorText('HTTP 500', '')).toBe('HTTP 500');
    expect(errorText('HTTP 500', '   ')).toBe('HTTP 500');
    expect(errorText('HTTP 500', undefined)).toBe('HTTP 500');
    expect(errorText('HTTP 500', '  Lỗi thật  ')).toBe('Lỗi thật');
  });
  it('UserDetail roles dùng errorText, không còn ?? trần', () => {
    const s = readFileSync(
      join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(s).toContain("errorText(`Không tải được vai trò (HTTP ${r.status})`, body?.error)");
    expect(s).not.toContain('body?.error ?? `Không tải được vai trò');
  });
});
