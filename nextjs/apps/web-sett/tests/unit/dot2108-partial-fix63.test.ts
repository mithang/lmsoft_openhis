import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bffCount } from '@/lib/bff-envelope';
import { isOpsSnapshotData, isQueueSnapshotData } from '@/lib/offline-snapshot';

// dot-2108 (partial-fix63): bffCount/snapshot 1e21 + queue total<rows.
describe('dot-2108 sett total/snapshot guard (partial-fix63)', () => {
  it('bffCount: nguyên an toàn giữ, 1e21/Infinity/lẻ/âm/chuỗi lùi fallback', () => {
    expect(bffCount(0, 9)).toBe(0);
    expect(bffCount(42, 9)).toBe(42);
    for (const bad of [1e21, Number.POSITIVE_INFINITY, Number.NaN, 2.5, -1, '42', {}, null]) {
      expect(bffCount(bad, 9)).toBe(9);
    }
  });
  it('snapshot: total/count 1e21 hỏng, nguyên thật giữ', () => {
    expect(isQueueSnapshotData({ rows: [{ brxm: 'A' }], total: 1 })).toBe(true);
    expect(isQueueSnapshotData({ rows: [], total: 1e21 })).toBe(false);
    expect(
      isOpsSnapshotData({
        opdRows: [], inHosRows: [],
        feeGroups: [{ label: 'X', count: 1e21, totalFee: 1, feeCases: 1, avgFee: 1 }],
      }),
    ).toBe(false);
  });
  it('QueueBoard khôi phục snapshot nâng total bằng số dòng thật', () => {
    const s = readFileSync(join(process.cwd(), 'src/components/QueueBoard.tsx'), 'utf8');
    expect(s).toContain('Math.max(snap.data.total, snap.data.rows.length)');
  });
});
