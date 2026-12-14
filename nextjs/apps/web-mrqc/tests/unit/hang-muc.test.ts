import { describe, expect, it } from 'vitest';
import { summarizeHangMucTypes } from '@/lib/hang-muc';
import type { BllxRecord, BlmbRecord } from '@/lib/manage-api';

/**
 * Unit dot-129 #142 — tóm tắt loại mẫu cho /hang-muc.
 * Fixture rút từ probe dot-83/research-17 (6 loại, 14 mẫu); không gọi mạng.
 */
const TYPES: BllxRecord[] = [
  { Id: 't-yzd', OrganizeId: 'org', Bllx: 'yzd', Bllxmc: 'Y lenh don', ParentId: null, IsRoot: '1' },
  { Id: 't-4', OrganizeId: 'org', Bllx: '4', Bllxmc: 'Van ban cham soc', ParentId: null, IsRoot: '1' },
  { Id: 't-1', OrganizeId: 'org', Bllx: '1', Bllxmc: 'Vao/ra vien Ghi chep', ParentId: null, IsRoot: '1' },
  { Id: 't-3', OrganizeId: 'org', Bllx: '3', Bllxmc: 'Van ban khac', ParentId: null, IsRoot: '1' },
  { Id: 't-5', OrganizeId: 'org', Bllx: '5', Bllxmc: 'Trang dau benh an', ParentId: null, IsRoot: '1' },
  { Id: 't-2', OrganizeId: 'org', Bllx: '2', Bllxmc: 'Ho so dien bien benh', ParentId: null, IsRoot: '1' },
];

function tpl(id: string, bllx: string): BlmbRecord {
  return { Id: id, OrganizeId: 'org', Mbbm: id, Mbmc: id, BllxId: null, Bllxmc: null, Mblj: '', Bllx: bllx };
}
// 14 mẫu đúng phân bố thật: 1:4, 3:4, 2:2, yzd:2, 5:1, 4:1
const TEMPLATES: BlmbRecord[] = [
  tpl('m1', '1'), tpl('m2', '2'), tpl('m3', '3'), tpl('m4', '1'), tpl('m5', '5'),
  tpl('m6', 'yzd'), tpl('m7', '1'), tpl('m8', '1'), tpl('m9', '2'), tpl('m10', '4'),
  tpl('m11', 'yzd'), tpl('m12', '3'), tpl('m13', '3'), tpl('m14', '3'),
];

describe('summarizeHangMucTypes — /hang-muc (dot-129)', () => {
  it('6 loại + 14 mẫu, đúng số mẫu từng loại, giữ thứ tự API', () => {
    const s = summarizeHangMucTypes(TYPES, TEMPLATES);
    expect(s.totalTypes).toBe(6);
    expect(s.totalTemplates).toBe(14);
    expect(s.unmatchedTemplates).toBe(0);
    expect(s.types.map((t) => [t.code, t.templateCount])).toEqual([
      ['yzd', 2], ['4', 1], ['1', 4], ['3', 4], ['5', 1], ['2', 2],
    ]);
    expect(s.types[0].name).toBe('Y lenh don');
  });

  it('mẫu mã loại lạ → unmatched, không gán bừa vào loại nào', () => {
    const s = summarizeHangMucTypes(TYPES, [...TEMPLATES, tpl('mx', 'la'), tpl('my', '')]);
    expect(s.totalTemplates).toBe(16);
    expect(s.unmatchedTemplates).toBe(2);
    expect(s.types.reduce((a, t) => a + t.templateCount, 0)).toBe(14);
  });

  it('rỗng → 0/0 (trạng thái empty trung thực)', () => {
    expect(summarizeHangMucTypes([], [])).toEqual({
      types: [], totalTypes: 0, totalTemplates: 0, unmatchedTemplates: 0,
    });
  });

  it('loại thiếu tên/mã → chuỗi rỗng, không crash', () => {
    const s = summarizeHangMucTypes(
      [{ Id: null, OrganizeId: null, Bllx: null, Bllxmc: null, ParentId: null, IsRoot: null }],
      [],
    );
    expect(s.types).toEqual([{ id: '', code: '', name: '', templateCount: 0 }]);
  });
});
