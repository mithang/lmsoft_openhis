import { describe, expect, it } from 'vitest';
import { normalizeRows } from '@/components/BaseCrudClient';
import { browsePageState } from '@/components/ServerPagedBrowse';
import { usersPageState } from '@/app/quan-tri/nguoi-dung/UsersClient';

// dot-2107 (partial-fix62): chốt semantics total — không trunc
// lẻ/1e21, chuỗi số nguyên (records) giữ nhưng cực dài lùi dòng thật.
describe('dot-2107 base-web total semantics (partial-fix62)', () => {
  it('normalizeRows fail-closed (dot-2173): records chuỗi/lẻ/1e21 là null', () => {
    // dot-2173 (partial-fix126): records chuỗi nguyên từng giữ
    // (jqGrid) và records hỏng từng lùi dòng thật (dot-2107); spec
    // BFF BasePagedSchema records luôn số nguyên nên nay lệch
    // spec là null -> lỗi tường minh, không fallback lặng.
    const rows = [{ Id: '1' }, { Id: '2' }];
    expect(normalizeRows({ rows, records: 25 })?.total).toBe(25);
    for (const bad of ['25', 2.5, 1e21, Number.POSITIVE_INFINITY, '9'.repeat(400)]) {
      expect(normalizeRows({ rows, records: bad })).toBeNull();
    }
  });

  it('usersPageState (dot-2169) + browsePageState (dot-2173) fail-closed', () => {
    // dot-2169 (partial-fix122): usersPageState như web-or dot-2168
    // — dòng rác/total hỏng/total < dòng thật là null, không
    // lọc/fallback/Math.max. dot-2173 (partial-fix126) đóng
    // residual browsePageState cùng mẫu.
    const data = [{ account: 'a' }, null, 5, 'x', [{ account: 'b' }]];
    expect(usersPageState(data, 7)).toBeNull();
    expect(usersPageState([{ account: 'a' }], 7)).toMatchObject({ total: 7 });
    expect(usersPageState([{ account: 'a' }], 7)?.rows).toHaveLength(1);
    expect(usersPageState([], 0)).toEqual({ rows: [], total: 0 });
    expect(usersPageState([], 7)).toEqual({ rows: [], total: 7 });
    expect(browsePageState(data, 23949)).toBeNull();
    expect(browsePageState([{ ypCode: 'a' }], 23949)).toEqual({
      rows: [{ ypCode: 'a' }],
      total: 23949,
    });
    expect(browsePageState([], 0)).toEqual({ rows: [], total: 0 });
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '7', 1e21, null]) {
      expect(usersPageState([{ account: 'a' }], bad)).toBeNull();
      expect(browsePageState([{ ypCode: 'a' }], bad)).toBeNull();
    }
    expect(usersPageState([{ account: 'a' }, { account: 'b' }], 1)).toBeNull();
    expect(browsePageState([{ ypCode: 'a' }, { ypCode: 'b' }], 1)).toBeNull();
  });
});
