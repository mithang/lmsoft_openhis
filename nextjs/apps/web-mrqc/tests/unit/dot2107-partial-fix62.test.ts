import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/app/nguoi-dung/UsersClient';

// dot-2107 (partial-fix62): mrqc UsersClient còn floor total lẻ/1e21,
// dòng null crash, error ?? — mẫu dot-2104 (BFF zod int nonnegative).
describe('dot-2107 mrqc usersPageState (partial-fix62)', () => {
  it('lọc dòng rác, total thật giữ/nâng bằng dòng thật', () => {
    const st = usersPageState([{ account: 'a' }, null, 5, [{ account: 'b' }]], 7);
    expect(st.rows).toHaveLength(1);
    expect(st.total).toBe(7);
    expect(usersPageState([{ account: 'a' }, { account: 'b' }], 1).total).toBe(2);
  });

  it('total Infinity/âm/lẻ/chuỗi/1e21 lùi số dòng', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '7', 1e21, null]) {
      expect(usersPageState([{ account: 'a' }], bad).total).toBe(1);
    }
  });

  it('không còn error ?? / Math.floor(total) trong UsersClient', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/nguoi-dung/UsersClient.tsx'), 'utf8');
    expect(src).not.toMatch(/\berror\s*\?\?/);
    expect(src).not.toContain('Math.floor(body.total)');
  });
});
