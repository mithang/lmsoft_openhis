import { describe, expect, it } from 'vitest';
import { parseTreeNodeRows } from '@/lib/tree-node-schema';

/**
 * Vòng 50 S4: typed schema fail-closed cho payload node cây lựa
 * chọn {id, text, value, parentId} (ItemsType_GetTreeJson và các
 * GetTreeSelectJson cấp cha). Trước đây parseItemsTypeTree /
 * parseParentTree fail-soft im lặng: payload không phải mảng -> []
 * như cây rỗng thật, dòng thiếu id bị bỏ, field sai kiểu bị ép ''
 * rồi lùi dự phòng, trùng id khác tên giữ dòng đầu. Schema mới báo
 * lỗi rõ khi lệch spec, giữ nguyên []/0/null thật. Chưa nối caller
 * trong vòng này (ngoài phạm vi sửa được giao) — xem
 * docs/round50-s4-workflow.md.
 */
const ERR = 'Dữ liệu cây lựa chọn không hợp lệ';

describe('round50 S4 parseTreeNodeRows typed fail-closed', () => {
  it('node đầy đủ đúng kiểu chuẩn hóa đúng, field lạ giữ trong raw', () => {
    const data = [
      { id: 'g1', text: 'Nhóm gốc', value: 'GRP', parentId: null, truongLa: { giu: true } },
      { id: 'g2', text: 'Nhóm con', value: 'SUB', parentId: 'g1' },
    ];
    const rows = parseTreeNodeRows(data);
    expect(rows).toEqual([
      { id: 'g1', name: 'Nhóm gốc', value: 'GRP', parentId: '', raw: data[0] },
      { id: 'g2', name: 'Nhóm con', value: 'SUB', parentId: 'g1', raw: data[1] },
    ]);
  });

  it('[] thật giữ nguyên, không lẫn với payload hỏng', () => {
    expect(parseTreeNodeRows([])).toEqual([]);
  });

  it('id số 0 và dlId số giữ nguyên dạng chuỗi, parentId 0 là gốc', () => {
    expect(parseTreeNodeRows([{ id: 0, text: 'Gốc', value: 0, parentId: 0 }])).toEqual([
      expect.objectContaining({ id: '0', name: 'Gốc', value: '0', parentId: '' }),
    ]);
    expect(
      parseTreeNodeRows([{ id: 7, text: 'Nhóm thu phí', value: 7, parentId: '0' }])[0],
    ).toMatchObject({ id: '7', value: '7', parentId: '' });
  });

  it('field thiếu/null/undefined hợp lệ, lùi field dự phòng Id/Name/Code/ParentId', () => {
    const rows = parseTreeNodeRows([
      { Id: 'a', Name: 'Tên A', Code: 'A', ParentId: null },
      { id: 'b', text: null, Name: 'Tên B', value: undefined, Code: 'B', parentId: undefined },
      { id: 'c' },
    ]);
    expect(rows.map(({ raw: _raw, ...r }) => r)).toEqual([
      { id: 'a', name: 'Tên A', value: 'A', parentId: '' },
      { id: 'b', name: 'Tên B', value: 'B', parentId: '' },
      { id: 'c', name: '', value: '', parentId: '' },
    ]);
  });

  it('chuỗi được trim như parser cũ, tên rỗng sau trim lùi dự phòng', () => {
    const rows = parseTreeNodeRows([
      { id: ' a ', text: '  ', Name: ' Tên A ', value: ' A ', parentId: ' ' },
    ]);
    expect(rows[0]).toMatchObject({ id: 'a', name: 'Tên A', value: 'A', parentId: '' });
  });

  it('data không phải mảng -> ném lỗi, không [] giả', () => {
    for (const bad of [undefined, null, {}, { rows: [] }, 'g1', 0, true]) {
      expect(() => parseTreeNodeRows(bad), String(bad)).toThrow(ERR);
    }
  });

  it('mảng thưa có lỗ hoặc gắn thuộc tính riêng -> ném lỗi', () => {
    const sparse: unknown[] = [];
    sparse[1] = { id: 'a', text: 'A' };
    expect(() => parseTreeNodeRows(sparse)).toThrow(ERR);
    const extra = [{ id: 'a', text: 'A' }] as unknown[] & { count?: number };
    extra.count = 1;
    expect(() => parseTreeNodeRows(extra)).toThrow(ERR);
  });

  it('dòng không phải bản ghi thuần -> ném lỗi, không bỏ qua im lặng', () => {
    class Row {
      id = 'a';
    }
    const inherited = Object.create({ id: 'a' }) as object;
    for (const bad of [
      [null],
      ['a'],
      [42],
      [true],
      [[{ id: 'a' }]],
      [new Date(0)],
      [new Row()],
      [inherited],
      [{ id: 'a', text: 'A' }, null],
    ]) {
      expect(() => parseTreeNodeRows(bad)).toThrow(ERR);
    }
    // Bản ghi không prototype (JSON tương đương) vẫn hợp lệ.
    const nullProto = Object.assign(Object.create(null) as object, { id: 'a', text: 'A' });
    expect(parseTreeNodeRows([nullProto])).toHaveLength(1);
  });

  it('thiếu id hoặc id rỗng -> ném lỗi thay vì bỏ node', () => {
    for (const bad of [[{}], [{ text: 'A' }], [{ id: '' }], [{ id: '  ' }], [{ id: null }]]) {
      expect(() => parseTreeNodeRows(bad)).toThrow(ERR);
    }
  });

  it('field đã biết sai kiểu -> ném lỗi, kể cả field dự phòng không được chọn', () => {
    for (const field of [
      'id',
      'Id',
      'text',
      'Name',
      'name',
      'value',
      'Code',
      'code',
      'parentId',
      'ParentId',
    ]) {
      for (const v of [true, {}, [], Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(
          () => parseTreeNodeRows([{ id: 'a', text: 'A', [field]: v }]),
          `${field}=${String(v)}`,
        ).toThrow(ERR);
      }
    }
  });

  it('trùng id giống hệt nhau gộp còn một, khác tên/mã/cha -> ném lỗi', () => {
    const dup = [
      { id: 'a', text: 'A', value: 'A', parentId: null },
      { id: 'a', text: 'A', value: 'A', parentId: '0' },
    ];
    expect(parseTreeNodeRows(dup)).toHaveLength(1);
    for (const conflict of [
      { id: 'a', text: 'Khác', value: 'A', parentId: null },
      { id: 'a', text: 'A', value: 'KHAC', parentId: null },
      { id: 'a', text: 'A', value: 'A', parentId: 'b' },
    ]) {
      expect(() => parseTreeNodeRows([dup[0], conflict])).toThrow(ERR);
    }
  });

  it('parentId trỏ node lạ/tự trỏ giữ nguyên cho tầng dựng cây xử lý', () => {
    const rows = parseTreeNodeRows([
      { id: 'a', text: 'A', parentId: 'khong-ton-tai' },
      { id: 'b', text: 'B', parentId: 'b' },
    ]);
    expect(rows.map((r) => r.parentId)).toEqual(['khong-ton-tai', 'b']);
  });
});
