import { describe, expect, it } from 'vitest';
import { extractCqfsItems } from '@/lib/cyfs-dictionary';
import { extractDepartmentItems } from '@/lib/department-dictionary';
import { parseRoomList } from '@/lib/or-catalog-options';
import { genderLabel, yesNoLabel, ztLabel } from '@/lib/or-enum-labels';
import { zybzLabel } from '@/lib/pat-enum-labels';

describe('dot-2056 partial-fix18 (web-or)', () => {
  it('enum: mảng/object/Infinity —, zt bool thật giữ, mã đệm khớp', () => {
    expect(yesNoLabel(['1'])).toBe('—');
    expect(genderLabel({})).toBe('—');
    expect(zybzLabel(Number.POSITIVE_INFINITY)).toBe('—');
    expect(ztLabel(true)).toBe('Hiệu lực');
    expect(ztLabel(false)).toBe('Không hiệu lực');
    expect(yesNoLabel(' 1 ')).toBe('Có');
  });
  it('catalog/dictionary: code/name rác bị bỏ, scalar thật giữ', () => {
    expect(parseRoomList([{ Code: ['P1'], Name: 'Phòng 1' }, { Code: ' P2 ', Name: ' Phòng 2 ' }]))
      .toEqual([{ code: 'P2', name: 'Phòng 2' }]);
    expect(extractCqfsItems([{ type: 'cqfs', items: [{ code: {}, name: 'X' }, { code: '2', name: 'Khỏi' }] }]))
      .toEqual([{ code: '2', name: 'Khỏi' }]);
    expect(extractDepartmentItems(
      [{ code: ['K1'], name: 'Khoa 1', organizeId: 'org1', zt: '1' },
       { code: 'K2', name: 'Khoa 2', organizeId: 'org1', zt: '1' }],
      ['org1'],
    )).toEqual([{ code: 'K2', name: 'Khoa 2' }]);
  });
});
