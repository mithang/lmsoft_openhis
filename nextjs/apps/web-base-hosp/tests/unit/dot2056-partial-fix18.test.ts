import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cellText } from '@/components/CatalogClient';

describe('dot-2056 partial-fix18 (web-base-hosp)', () => {
  it('placeholder dùng … không phải ...', () => {
    const page = readFileSync('src/app/page.tsx', 'utf8');
    expect(page).toContain('placeholder="Tìm theo tên / mã / mã vần…"');
    expect(page).not.toContain('mã vần..."');
  });
  it('cellText count/keys: bool Có/Không, Infinity/NaN —, scalar thật giữ', () => {
    expect(cellText(true, 'count')).toBe('Có');
    expect(cellText(false, 'keys')).toBe('Không');
    expect(cellText(Number.POSITIVE_INFINITY, 'count')).toBe('—');
    expect(cellText(Number.NaN, 'keys')).toBe('—');
    expect(cellText(' 3 ', 'count')).toBe('3');
    expect(cellText({ a: 1, b: 2 }, 'count')).toBe('2 mục');
  });
});
