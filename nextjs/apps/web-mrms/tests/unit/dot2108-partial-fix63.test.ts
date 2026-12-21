import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parityTotalOf } from '@/components/MrmsParity';

// dot-2108 (partial-fix63): parity records/total + error guard.
describe('dot-2108 mrms parity total guard (partial-fix63)', () => {
  it('records nguyên/chuỗi nguyên giữ, nâng tối thiểu bằng dòng thật', () => {
    expect(parityTotalOf({ records: 300 }, [{}, {}])).toBe(300);
    expect(parityTotalOf({ records: '42' }, [{}])).toBe(42);
    expect(parityTotalOf({ records: 2 }, [{}, {}, {}])).toBe(3);
    expect(parityTotalOf({ records: 0 }, [])).toBe(0);
    expect(parityTotalOf({ records: 1 }, [{}])).toBe(1);
  });
  it('records hỏng thử total, cả hai hỏng lùi số dòng', () => {
    expect(parityTotalOf({ records: 'abc', total: 9 }, [{}])).toBe(9);
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, 1e21, '9'.repeat(400), {}]) {
      expect(parityTotalOf({ records: bad, total: bad }, [{}])).toBe(1);
    }
    expect(parityTotalOf(null, [{}, {}])).toBe(2);
    expect(parityTotalOf([{ records: 99 }], [{}])).toBe(1);
  });
  it('callParity/UserDetail error guard, không còn ||/?? trần', () => {
    const parity = readFileSync(join(process.cwd(), 'src/components/MrmsParity.tsx'), 'utf8');
    expect(parity).not.toContain('json?.error ||');
    const detail = readFileSync(
      join(process.cwd(), 'src/app/he-thong/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(detail).not.toContain('body?.error ??');
  });
});
