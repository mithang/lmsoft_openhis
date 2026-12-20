import { describe, expect, it } from 'vitest';
import {
  columnCellText,
  isEmptyCellValue,
  lookupNestedRows,
  lookupObjectRows,
} from '@/lib/or-lookup';

/**
 * dot-1445 (residual dot-1424): cột không format nhận [] ở DataTable
 * array-mode vẫn hiện '[]' vì isEmptyCellValue chưa coi mảng rỗng là
 * rỗng, còn formatCellValue (@his-next/i18n) JSON.stringify mọi object.
 * Object rỗng {} cùng nhánh đó hiện '{}' nên cùng logic. Mảng/object có
 * phần tử giữ nguyên hiển thị cũ; 0/false là giá trị thật. Caller
 * object/nested-mode đều đã guard `typeof v !== 'object'` nên hành vi
 * bỏ dòng/khóa rỗng không đổi. Payload/filter/edit-delete/BFF không đổi.
 */
// format mặc định mô phỏng đúng nhánh liên quan của cell()/formatCellValue:
// null/undefined/'' -> '—', boolean -> Có/Không, object -> JSON.stringify.
const cell = (v: unknown): string =>
  v === null || v === undefined || v === ''
    ? '—'
    : typeof v === 'boolean'
      ? v
        ? 'Có'
        : 'Không'
      : typeof v === 'object'
        ? JSON.stringify(v)
        : String(v);

describe('dot-1445 OR ô mảng/object rỗng hiện — nhất quán', () => {
  it('isEmptyCellValue: [] và {} rỗng, có phần tử/0/false không', () => {
    expect(isEmptyCellValue([])).toBe(true);
    expect(isEmptyCellValue({})).toBe(true);
    expect(isEmptyCellValue(Object.create(null))).toBe(true);
    for (const v of [['1'], [0], [false], [''], { a: 1 }, { a: null }, 0, false, '0']) {
      expect(isEmptyCellValue(v), JSON.stringify(v)).toBe(false);
    }
    // Không phải plain object thì không bị coi rỗng dù không có key.
    expect(isEmptyCellValue(new Date(0))).toBe(false);
  });

  it('array-mode cột không format: [] -> — (parent hiện []), {} -> — (parent {})', () => {
    expect(columnCellText({ key: 'ssdm', label: 'Mã phẫu thuật' }, [], cell)).toBe('—');
    expect(columnCellText({ key: 'x', label: 'X' }, {}, cell)).toBe('—');
  });

  it('array-mode cột có format: []/{} bị chặn trước format, không lọt nhãn lạ', () => {
    const col = { key: 'x', label: 'X', format: (v: unknown) => `FMT:${JSON.stringify(v)}` };
    expect(columnCellText(col, [], cell)).toBe('—');
    expect(columnCellText(col, {}, cell)).toBe('—');
  });

  it('mảng/object có phần tử giữ nguyên hiển thị cũ, giá trị thật/0/false nguyên', () => {
    const plain = { key: 'x', label: 'X' };
    expect(columnCellText(plain, ['1', '2'], cell)).toBe('["1","2"]');
    expect(columnCellText(plain, [0], cell)).toBe('[0]');
    expect(columnCellText(plain, [''], cell)).toBe('[""]');
    expect(columnCellText(plain, { a: 1 }, cell)).toBe('{"a":1}');
    expect(columnCellText(plain, 'BN', cell)).toBe('BN');
    expect(columnCellText(plain, 0, cell)).toBe('0');
    expect(columnCellText(plain, false, cell)).toBe('Không');
    const col = { key: 'x', label: 'X', format: (v: unknown) => `FMT:${JSON.stringify(v)}` };
    expect(columnCellText(col, ['1'], cell)).toBe('FMT:["1"]');
    expect(columnCellText(col, 0, cell)).toBe('FMT:0');
  });

  it('object/nested-mode không đổi: []/{} bỏ dòng/khóa, mảng scalar vẫn nối', () => {
    expect(
      lookupObjectRows(
        { xm: 'BN', ssdm: [], extra: {}, ss: ['1', '2'], zybz: 0 },
        [
          { key: 'xm', label: 'Họ tên' },
          { key: 'ssdm', label: 'Mã phẫu thuật' },
          { key: 'extra', label: 'Khác' },
          { key: 'ss', label: 'Phẫu thuật' },
          { key: 'zybz', label: 'Dấu hiệu đang nằm viện' },
        ],
        cell,
      ),
    ).toEqual([
      { field: 'Họ tên', value: 'BN' },
      { field: 'Phẫu thuật', value: '1, 2' },
      { field: 'Dấu hiệu đang nằm viện', value: '0' },
    ]);
    const rows = lookupNestedRows(
      { ss: [{ ssdm: '1', tags: [], meta: {} }, { ssdm: '2', tags: ['a'] }] },
      {
        key: 'ss',
        title: 'Phẫu thuật',
        columns: [
          { key: 'ssdm', label: 'Mã' },
          { key: 'tags', label: 'Thẻ' },
          { key: 'meta', label: 'Meta' },
        ],
      },
    );
    expect(rows).toEqual([{ ssdm: '1' }, { ssdm: '2' }]);
    expect(columnCellText({ key: 'tags', label: 'Thẻ' }, rows[0].tags, cell)).toBe('—');
  });
});
