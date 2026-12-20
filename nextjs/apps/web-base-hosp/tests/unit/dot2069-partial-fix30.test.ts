import { describe, expect, it } from 'vitest';
import { filterGroups, normalizeGroups } from '@/lib/sys-dictionary';

/** dot-2069 partial-fix30: Base HOSP sys-dictionary String(v) khớp giả code bool/mảng/Infinity (mẫu PDS cùng vòng). */
describe('dot-2069 Base HOSP tìm kiếm từ điển không ép kiểu rác', () => {
  it('code bool/mảng không khớp giả, code chuỗi thật vẫn khớp', () => {
    const groups = normalizeGroups([
      { type: 'A', items: [{ name: 'x', code: true as unknown as string, zt: '1' }] },
      { type: 'B', items: [{ name: 'y', code: ['001'] as unknown as string, zt: '1' }] },
      { type: 'C', items: [{ name: 'z', code: '001', zt: '1' }] },
    ]);
    expect(filterGroups(groups, 'true')).toHaveLength(0);
    expect(filterGroups(groups, '001').map((g) => g.type)).toEqual(['C']);
  });
});
