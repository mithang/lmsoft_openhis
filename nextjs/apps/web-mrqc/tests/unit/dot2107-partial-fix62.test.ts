import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/app/nguoi-dung/UsersClient';

// dot-2107 (partial-fix62): mrqc UsersClient còn floor total lẻ/1e21,
// dòng null crash, error ?? — mẫu dot-2104 (BFF zod int nonnegative).
// dot-2170 (partial-fix123): usersPageState chuyển fail-closed như
// dot-2168/2169 — dòng rác/total hỏng/total < dòng thật là null
// (lỗi tường minh), không lọc/fallback/Math.max nữa.
describe('dot-2107 mrqc usersPageState (partial-fix62)', () => {
  it('dòng rác -> null, total thật giữ nguyên, total < dòng -> null', () => {
    expect(usersPageState([{ account: 'a' }, null, 5, [{ account: 'b' }]], 7)).toBeNull();
    const st = usersPageState([{ account: 'a' }], 7);
    expect(st?.rows).toHaveLength(1);
    expect(st?.total).toBe(7);
    expect(usersPageState([{ account: 'a' }, { account: 'b' }], 1)).toBeNull();
    expect(usersPageState([], 0)).toEqual({ rows: [], total: 0 });
    expect(usersPageState([], 7)).toEqual({ rows: [], total: 7 });
  });

  it('total Infinity/âm/lẻ/chuỗi/1e21 -> null, không lùi số dòng', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '7', 1e21, null]) {
      expect(usersPageState([{ account: 'a' }], bad)).toBeNull();
    }
    expect(usersPageState(null, 7)).toBeNull();
  });

  it('không còn error ?? / Math.floor(total) trong UsersClient', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/nguoi-dung/UsersClient.tsx'), 'utf8');
    expect(src).not.toMatch(/\berror\s*\?\?/);
    expect(src).not.toContain('Math.floor(body.total)');
  });
});
