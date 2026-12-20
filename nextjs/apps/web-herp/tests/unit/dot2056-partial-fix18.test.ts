import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { redactLogDescription } from '@/lib/herp-api';

describe('dot-2056 partial-fix18 (web-herp)', () => {
  it('redactLogDescription: rác rỗng, chuỗi thật vẫn che secret', () => {
    expect(redactLogDescription({})).toBe('');
    expect(redactLogDescription(['x'])).toBe('');
    expect(redactLogDescription(true)).toBe('');
    expect(redactLogDescription(Number.POSITIVE_INFINITY)).toBe('');
    expect(redactLogDescription('password=abc123 ok')).toBe('password=*** ok');
    expect(redactLogDescription(42)).toBe('42');
  });
  it('nhãn enum HerpViews/YyQueryView chỉ khớp mã scalar (needle)', () => {
    for (const f of ['src/components/HerpViews.tsx', 'src/components/YyQueryView.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain('dot-2056: nhãn enum chỉ khớp mã scalar trim');
      expect(src).not.toContain('c.format[String(v)]');
    }
  });
});
