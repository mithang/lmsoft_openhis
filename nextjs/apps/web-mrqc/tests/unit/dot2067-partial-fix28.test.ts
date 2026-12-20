import { describe, expect, it } from 'vitest';
import { normalizeMenuNode } from '@/lib/menu';

/**
 * dot-2067 partial fix28 (verify63): alias đầu rác/trắng không chặn
 * alias thật phía sau (mẫu pickIdentityText SSO dot-2064); mã
 * 'Infinity'/'NaN' dạng chữ không phải identity thật.
 */
describe('dot-2067 MRQC menu alias fallback', () => {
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
