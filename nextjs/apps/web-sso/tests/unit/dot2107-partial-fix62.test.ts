import { describe, expect, it } from 'vitest';
import { menuParentOptions, menuSyncState } from '@/app/quan-tri/menu/dong-bo/MenuSyncClient';

// dot-2107 (partial-fix62): MenuSyncClient đếm trần + dòng/options rác.
describe('dot-2107 sso menuSyncState (partial-fix62)', () => {
  const rows = [
    { id: '1', name: 'A', isSync: true },
    { id: '2', name: 'B', isSync: false },
  ];

  it('bộ ba đếm nhất quán với dòng thật thì giữ (showSync tập con)', () => {
    expect(menuSyncState([rows[0]], 10, 59, 69)).toMatchObject({
      syncCount: 10,
      nonsyncCount: 59,
      totalApp: 69,
    });
    expect(menuSyncState(rows, 1, 1, 2).rows).toHaveLength(2);
  });

  it('đếm Infinity/âm/lẻ/chuỗi/1e21/mâu thuẫn lùi đếm từ dòng thật', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 1.5, '69', 1e21, null]) {
      expect(menuSyncState(rows, bad, bad, bad)).toMatchObject({
        syncCount: 1,
        nonsyncCount: 1,
        totalApp: 2,
      });
    }
    expect(menuSyncState(rows, 100, 0, 2)).toMatchObject({ syncCount: 1, totalApp: 2 });
  });

  it('dòng rác lọc, isSync chỉ true thật; parents rác lọc', () => {
    const st = menuSyncState(
      [...rows, null, 5, { id: { x: 1 }, name: 'C' }, { id: '3', name: 'D', isSync: 'true' }],
      null,
      null,
      null,
    );
    expect(st.rows.map((r) => r.id)).toEqual(['1', '2', '3']);
    expect(st.rows[2].isSync).toBe(false);
    expect(
      menuParentOptions([{ id: 'p1', text: 'Cha' }, null, { id: 5, text: 'X' }, { id: '', text: 'Y' }]),
    ).toEqual([{ id: 'p1', text: 'Cha' }]);
    expect(menuParentOptions({})).toEqual([]);
    expect(menuParentOptions(null)).toEqual([]);
  });
});
