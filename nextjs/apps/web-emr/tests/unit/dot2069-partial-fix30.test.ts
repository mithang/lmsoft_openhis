import { describe, expect, it } from 'vitest';
import { filterByKeyword } from '@/lib/manage-api';
import { rowMatchesKeyword, templateDutyListJson } from '@/lib/emr-ui-helpers';

/** dot-2069 partial-fix30: tìm kiếm String(v) khớp giả mảng/bool/Infinity/object; templateDuty ctrlLevel Number(['2']/true/'Infinity') và zt String(['0']) gửi mức/trạng thái giả xuống backend. */
describe('dot-2069 EMR tìm kiếm + phân công mẫu không ép kiểu rác', () => {
  it('filterByKeyword chỉ khớp chuỗi thật/số hữu hạn', () => {
    const rows = [
      { name: ['benh an'] },
      { name: true },
      { name: Infinity },
      { name: { toString: () => 'benh an' } },
      { name: 'Benh an noi khoa' },
      { name: 42 },
    ] as unknown as Record<string, unknown>[];
    expect(filterByKeyword(rows, 'benh an', ['name'])).toHaveLength(1);
    expect(filterByKeyword(rows, 'true', ['name'])).toHaveLength(0);
    expect(filterByKeyword(rows, 'infinity', ['name'])).toHaveLength(0);
    expect(filterByKeyword(rows, '42', ['name'])).toHaveLength(1);
  });

  it('rowMatchesKeyword (SysStaffClient) cùng guard', () => {
    expect(rowMatchesKeyword({ name: ['nguyen'] }, 'nguyen')).toBe(false);
    expect(rowMatchesKeyword({ zt: true }, 'true')).toBe(false);
    expect(rowMatchesKeyword({ name: 'Nguyen Van A' }, 'nguyen')).toBe(true);
    expect(rowMatchesKeyword({ gh: 123 }, '123')).toBe(true);
    expect(rowMatchesKeyword({ name: 'x' }, '  ')).toBe(true);
  });

  it('templateDutyListJson: ctrlLevel rác -> 0 bị lọc như gốc lev=0, zt rác -> mặc định 1 như vắng', () => {
    const json = templateDutyListJson([
      { gxId: 'a', dutyCode: 'd1', ctrlLevel: ['2'], zt: '1' },
      { gxId: 'b', dutyCode: 'd2', ctrlLevel: true, zt: '1' },
      { gxId: 'c', dutyCode: 'd3', ctrlLevel: 'Infinity', zt: '1' },
      { gxId: 'd', dutyCode: 'd4', ctrlLevel: 2, zt: ['0'] },
      { gxId: 'e', dutyCode: 'd5', ctrlLevel: '1', zt: '0' },
    ] as unknown as Record<string, unknown>[]);
    expect(JSON.parse(json)).toEqual([
      { gxId: 'd', dutyCode: 'd4', dutyName: '', ctrlLevel: 2, zt: '1' },
      { gxId: 'e', dutyCode: 'd5', dutyName: '', ctrlLevel: 1, zt: '0' },
    ]);
  });
});
