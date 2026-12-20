import { describe, expect, it } from 'vitest';
import { filterNoticeGroups, groupYwlxLabel, normalizeNoticeGroups } from '@/lib/notice-group';

// dot-2064 (verify60, residual verify59): notice-group GroupTag
// filter/sort + zt/ywlx còn String(...)/.trim() trần — mảng
// ['ZKNotice01']/['1'] thành mã/zt thật, object khớp từ khóa
// 'object', zt không phải chuỗi vỡ .trim().
describe('dot-2064 MRQC notice-group identity', () => {
  it('normalize: zt rác loại, zt số 1/thiếu giữ, sắp GroupTag rác như vắng', () => {
    const rows = [
      { GroupTag: 'B', zt: ['1'] },
      { GroupTag: 'A', zt: 1 },
      { GroupTag: ['ZKNotice01'], zt: '1' },
      { GroupTag: 'C', zt: true },
      { GroupTag: 'D' },
      { GroupTag: {}, zt: '1' },
      { GroupTag: 'Infinity', zt: '1' },
    ] as never[];
    const out = normalizeNoticeGroups(rows);
    // Rác GroupTag (mảng/object/'Infinity') khóa '' đứng đầu, giữ
    // thứ tự gốc; A (zt số 1) và D (thiếu zt) giữ như cũ.
    expect(out.map((r) => r.GroupTag)).toEqual([['ZKNotice01'], {}, 'Infinity', 'A', 'D']);
  });
  it('filter: object/mảng/bool không khớp từ khóa giả, tên thật vẫn khớp', () => {
    const rows = [
      { GroupTag: {}, GroupName: ['Thong bao'], GroupDesc: true },
      { GroupTag: 'ZKNotice01', GroupName: 'Thong bao that', GroupDesc: null },
    ] as never[];
    expect(filterNoticeGroups(rows, 'object')).toHaveLength(0);
    expect(filterNoticeGroups(rows, 'thong bao').map((r) => r.GroupTag)).toEqual(['ZKNotice01']);
    expect(filterNoticeGroups(rows, 'zknotice01')).toHaveLength(1);
  });
  it('groupYwlxLabel: rác -> —, enum/mã lạ hữu hạn giữ', () => {
    for (const v of [NaN, Infinity, ['1'], true, {}, 'Infinity']) {
      expect(groupYwlxLabel(v as never)).toBe('—');
    }
    expect(groupYwlxLabel(0)).toBe('Chung');
    expect(groupYwlxLabel('2' as never)).toBe('Nằm viện');
    expect(groupYwlxLabel(9)).toBe('9');
    expect(groupYwlxLabel(null)).toBe('—');
  });
});
