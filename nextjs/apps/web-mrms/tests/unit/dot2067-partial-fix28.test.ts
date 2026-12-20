import { describe, expect, it } from 'vitest';
import { normalizeMenuNode } from '@/lib/menu';
import { filterByOrg, flagLabel, resolveOrganizeId, sortDepartments } from '@/lib/catalog';

/**
 * dot-2067 partial fix28 (verify63): alias đầu rác/trắng không chặn
 * alias thật phía sau (mẫu pickIdentityText SSO dot-2064); mã
 * 'Infinity'/'NaN' dạng chữ không phải identity/cờ thật.
 */
describe('dot-2067 MRMS menu alias fallback', () => {
  it('id/parentId/name/url/target: mảng/object/bool/trắng ở khóa đầu lùi khóa sau', () => {
    expect(
      normalizeMenuNode({
        id: ['m1'],
        Id: 'm1',
        parentId: { x: 1 },
        ParentId: 'p1',
        name: '   ',
        Name: 'Bao cao',
        urlAddress: true,
        UrlAddress: '  ',
        url: '/A',
        target: 7,
        Target: 'iframe',
      }),
    ).toEqual({ id: 'm1', parentId: 'p1', name: 'Bao cao', urlAddress: '/A', target: 'iframe' });
  });

  it("id/parentId 'Infinity'/'NaN' dạng chữ coi như thiếu, tên thật giữ nguyên", () => {
    const node = normalizeMenuNode({ id: 'Infinity', parentId: '-NaN', name: 'Infinity', target: 'expand' });
    expect(node.id).toBe('');
    expect(node.parentId).toBeNull();
    expect(node.name).toBe('Infinity');
  });

  it('giá trị thật đệm trắng được trim, số vẫn không thành mã (hợp đồng cũ)', () => {
    expect(normalizeMenuNode({ id: ' m2 ', parentId: ' p2 ', name: ' Khoa ', urlAddress: ' /B ', target: ' iframe ' })).toEqual({
      id: 'm2',
      parentId: 'p2',
      name: 'Khoa',
      urlAddress: '/B',
      target: 'iframe',
    });
    expect(normalizeMenuNode({ id: 123, name: 456 }).id).toBe('');
  });
});

describe('dot-2067 MRMS catalog org/flag/sort guard', () => {
  it('resolveOrganizeId: organizeId trắng/đệm không chặn topOrganizeId', () => {
    expect(resolveOrganizeId({ organizeId: '   ', topOrganizeId: 'org-top' } as never)).toBe('org-top');
    expect(resolveOrganizeId({ organizeId: ' org-1 ', topOrganizeId: 'org-top' } as never)).toBe('org-1');
    expect(resolveOrganizeId({ organizeId: ['org-1'], topOrganizeId: 'org-top' } as never)).toBe('org-top');
  });

  it('filterByOrg: org đệm/trắng so khớp sau trim, trắng = không có thông tin', () => {
    const rows = [
      { code: 'A', organizeId: ' ORG-1 ', topOrganizeId: null },
      { code: 'B', organizeId: '   ', topOrganizeId: null },
      { code: 'C', organizeId: 'org-2', topOrganizeId: '   ' },
    ];
    expect(filterByOrg(rows, ' org-1 ').map((r) => r.code)).toEqual(['A', 'B']);
    expect(filterByOrg(rows, '   ')).toHaveLength(3);
  });

  it("flagLabel: 'Infinity'/'NaN' dạng chữ là thiếu, mã lạ thật giữ", () => {
    expect(flagLabel('Infinity')).toBe('—');
    expect(flagLabel('-Infinity')).toBe('—');
    expect(flagLabel('NaN')).toBe('—');
    expect(flagLabel('2')).toBe('Mã 2');
  });

  it('sortDepartments: code/name rác runtime không thành khóa sắp xếp giả', () => {
    const rows = [
      { code: ['KS01'], name: 'Z' },
      { code: 'KS02', name: 'B' },
      { code: { x: 1 }, name: true },
      { code: 'KS01', name: 'A' },
    ] as never[];
    expect(sortDepartments(rows).map((r) => r.name)).toEqual([true, 'Z', 'A', 'B']);
  });
});
