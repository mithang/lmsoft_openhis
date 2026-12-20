import { describe, expect, it } from 'vitest';
import { flattenCheckTree, initialCheckTreeState, buildCheckTreePayload } from '@/lib/herp-check-tree';
import { mapProducerOptions } from '@/lib/herp-producer';
import { mapYySupplierOptions } from '@/lib/mua-hang-yy';

// dot-2063 (verify59): String(object/mảng/bool) còn sót ở selector/cây
// Herp — id rác thành mã tick/gửi thật (CSV rel kho, supplierId, QYBM).
describe('dot-2063 partial fix24 Herp identity rác', () => {
  it('check-tree: id/parent/text/checkstate rác không thành node tick gửi CSV', () => {
    const nodes = flattenCheckTree([
      { id: 'd1', text: 'Khoa A', parentId: null, checkstate: 1 },
      { id: ['d2'], text: 'Mảng id', parentId: null, checkstate: 1 },
      { id: { v: 'd3' }, text: 'Object id', checkstate: 1 },
      { id: true, text: 'Bool id', checkstate: 1 },
      { id: Infinity, text: 'Inf id', checkstate: 1 },
      { id: 'd4', text: { v: 'x' }, parentId: ['d1'], checkstate: true },
      { id: 'd5', text: ['Khoa E'], parentId: ' d1 ', checkstate: [1] },
      { id: 6, text: 'Khoa F', parentId: 'd1', checkstate: '1' },
    ]);
    expect(nodes.map((n) => [n.id, n.text, n.parentId, n.depth, n.checked])).toEqual([
      ['d1', 'Khoa A', '', 0, true],
      ['d4', 'd4', '', 0, false],
      ['d5', 'd5', 'd1', 1, false],
      ['6', 'Khoa F', 'd1', 1, true],
    ]);
    const state = initialCheckTreeState(
      [{ id: ['x'], checkstate: 1 }, { id: 'y', checkstate: true }],
      'wh1',
    );
    expect(buildCheckTreePayload(
      [{ name: 'departmentIds', label: 'Khoa phòng', action: 'WarehouseDeptTree' }],
      { departmentIds: state },
    )).toEqual({ departmentIds: '' });
  });

  it('producer: Id rác bỏ dòng, Id rác + id thật thì lấy id, name rác lùi Id', () => {
    expect(mapProducerOptions([
      { Id: 'p1', name: 'Nhà máy A' },
      { Id: ['p2'], name: 'Mảng' },
      { Id: { v: 3 }, name: 'Object' },
      { Id: true, name: 'Bool' },
      { Id: Infinity, name: 'Inf' },
      { Id: { v: 7 }, id: 'p7', name: ['Tên mảng'] },
      { id: 8, name: null },
    ])).toEqual([
      { id: 'p1', name: 'Nhà máy A' },
      { id: 'p7', name: 'p7' },
      { id: '8', name: '8' },
    ]);
  });

  it('yy supplier: py rác bỏ dòng, name rác lùi py', () => {
    expect(mapYySupplierOptions([
      { py: 'CTA', name: 'Công ty A' },
      { py: ['CTB'], name: 'Mảng' },
      { py: { v: 'CTC' }, name: 'Object' },
      { py: false, name: 'Bool' },
      { py: ' CTD ', name: { v: 'x' } },
    ])).toEqual([
      { py: 'CTA', name: 'Công ty A' },
      { py: 'CTD', name: 'CTD' },
    ]);
  });
});
