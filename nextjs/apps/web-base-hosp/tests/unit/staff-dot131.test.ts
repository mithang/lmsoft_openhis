import { describe, expect, it } from 'vitest';
import { countDistinctPeople, filterStaff, foldText, groupStaffByPerson, normalizeStaff, type StaffRow } from '@/lib/staff';

const row = (p: Partial<StaffRow>): StaffRow => ({ code: null, name: null, position: null, title: null, deptRole: null, hisCode: null, phone: null, ...p });

describe('staff dot-131', () => {
  it('normalize trim + rỗng thành null', () => {
    expect(normalizeStaff({ RYDM: ' 000000 ', RYXM: ' A ', RYGW: '', RYLXDH: null })).toEqual(
      row({ code: '000000', name: 'A' }));
  });
  it('foldText bỏ dấu', () => {
    expect(foldText('Điều dưỡng Đặng')).toBe('dieu duong dang');
  });
  it('filter không dấu + hoa/thường, keyword rỗng giữ nguyên', () => {
    const rows = [row({ code: 'bacsi', name: 'Bác sĩ', position: 'Trưởng khoa' }), row({ code: 'thungan', name: 'Thu ngân' })];
    expect(filterStaff(rows, 'BAC SI')).toHaveLength(1);
    expect(filterStaff(rows, 'truong')).toHaveLength(1);
    expect(filterStaff(rows, '  ')).toHaveLength(2);
    expect(filterStaff(rows, 'khong-co')).toHaveLength(0);
  });
  it('countDistinct + group gộp trùng chức vụ', () => {
    const rows = [row({ code: '000000', name: 'A', position: 'P1' }), row({ code: '000000', position: 'P2' }),
      row({ code: '000000', position: 'P1' }), row({ code: 'xzadmin', name: 'B', position: 'P1' }), row({})];
    expect(countDistinctPeople(rows)).toBe(2);
    const people = groupStaffByPerson(rows);
    expect(people).toHaveLength(2);
    expect(people[0]).toEqual({ code: '000000', name: 'A', positions: ['P1', 'P2'], rowCount: 3 });
  });
});
