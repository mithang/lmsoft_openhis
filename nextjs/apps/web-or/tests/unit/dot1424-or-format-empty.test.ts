import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cqfsNameMap, cyfsLabel } from '@/lib/cyfs-dictionary';
import { mzzybzLabel } from '@/lib/manage-api';
import {
  columnCellText,
  isEmptyCellValue,
  lookupNestedRows,
  lookupObjectRows,
} from '@/lib/or-lookup';
import { cardtypeLabel, ryfsLabel, zybzLabel } from '@/lib/pat-enum-labels';

/**
 * dot-1424 (residual nhỏ verify dot-1403): ô rỗng cột có format ở
 * DataTable array-mode hiện 'Chưa có dữ liệu' lệch '—' của cột không
 * format (cell -> formatCellValue @his-next/i18n: null/undefined/'' -> '—').
 * Rà mọi đường render cột format của web-or:
 * - array-mode DataTable (GridPanel/CatalogPanel/LookupPanel mảng/nested):
 *   rỗng -> '—' bất kể format, qua columnCellText.
 * - object-mode lookupObjectRows: convention hiện hành cả format lẫn
 *   không format là bỏ dòng rỗng -> giữ nguyên, không hiện '—'.
 * - nhãn format trực tiếp (zybz/ryfs/cardtype/cyfs + mzzybz scopeLabel
 *   render thẳng vào td ChargeItemSearch): rỗng -> '—'.
 * Giá trị lạ vẫn 'Mã X (chưa xác minh ý nghĩa)', giá trị thật nguyên nhãn,
 * 0/false là giá trị thật không phải rỗng. Payload/filter/edit-delete/BFF
 * không đổi. 'Chưa có dữ liệu' còn đúng ở trạng thái bảng/panel rỗng
 * (emptyDescription trang chủ, placeholder chi tiết người dùng) — không
 * phải ô dữ liệu nên không sửa.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const EMPTY = [null, undefined, '', '   '] as const;
// format mặc định giả lập cell()/formatCellValue cho cột không format.
const defaultFormat = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : String(v);

describe('dot-1424 OR ô rỗng cột format nhất quán —', () => {
  it('isEmptyCellValue: null/undefined/rỗng/khoảng trắng rỗng, 0/false không', () => {
    for (const v of EMPTY) expect(isEmptyCellValue(v), String(v)).toBe(true);
    for (const v of [0, false, '0', '2']) expect(isEmptyCellValue(v), String(v)).toBe(false);
  });

  it('array-mode columnCellText: cột format và không format đều — khi rỗng', () => {
    const names = cqfsNameMap([{ code: '2', name: 'Tên DB cho mã hai' }]);
    const formatCols = [
      { key: 'zybz', label: 'Dấu hiệu đang nằm viện', format: zybzLabel },
      { key: 'ryfs', label: 'Hình thức nhập viện', format: ryfsLabel },
      { key: 'cyfs', label: 'Phương thức ra khu', format: (v: unknown) => cyfsLabel(v, names) },
      { key: 'cardtype', label: 'Loại thẻ', format: cardtypeLabel },
      // format lạ tự trả chữ cho rỗng cũng bị chặn ở tầng render.
      { key: 'x', label: 'X', format: () => 'Chưa có dữ liệu' },
    ];
    for (const col of formatCols) {
      for (const v of EMPTY) {
        expect(columnCellText(col, v, defaultFormat), `${col.key}/${String(v)}`).toBe('—');
      }
    }
    for (const v of EMPTY) {
      expect(columnCellText({ key: 'xm', label: 'Họ tên' }, v, defaultFormat)).toBe('—');
    }
  });

  it('array-mode: giá trị thật nguyên nhãn, lạ giữ mã, 0 không bị nuốt', () => {
    expect(columnCellText({ key: 'zybz', label: 'Z', format: zybzLabel }, 0, defaultFormat))
      .toBe('Nhập viện mới');
    expect(columnCellText({ key: 'cardtype', label: 'C', format: cardtypeLabel }, '0', defaultFormat))
      .toBe('Thẻ từ BHYT');
    expect(columnCellText({ key: 'ryfs', label: 'R', format: ryfsLabel }, '1', defaultFormat))
      .toBe('Mã 1 (chưa xác minh ý nghĩa)');
    expect(columnCellText({ key: 'xm', label: 'Họ tên' }, 'BN', defaultFormat)).toBe('BN');
    expect(columnCellText({ key: 'zt', label: 'ZT' }, false, defaultFormat)).toBe('false');
  });

  it('nhãn format trực tiếp: rỗng —, lạ giữ mã, thật nguyên nhãn', () => {
    for (const v of EMPTY) {
      expect(zybzLabel(v)).toBe('—');
      expect(ryfsLabel(v)).toBe('—');
      expect(cardtypeLabel(v)).toBe('—');
      expect(cyfsLabel(v, null)).toBe('—');
      expect(cyfsLabel(v, cqfsNameMap([]))).toBe('—');
    }
    expect(mzzybzLabel(null)).toBe('—');
    expect(mzzybzLabel(undefined)).toBe('—');
    expect(mzzybzLabel('')).toBe('—');
    expect(mzzybzLabel('  ')).toBe('—');
    expect(mzzybzLabel('9')).toBe('Mã 9 (chưa xác minh ý nghĩa)');
    expect(mzzybzLabel('0')).toBe('Chung (ngoại + nội trú)');
    expect(zybzLabel('4')).toBe('Mã 4 (chưa xác minh ý nghĩa)');
  });

  it('object-mode lookupObjectRows: dòng rỗng bị bỏ cả format lẫn thường', () => {
    const rows = lookupObjectRows(
      { xm: 'BN', zybz: null, ryfs: '', cyfs: '   ', cardtype: undefined, ssdm: ['1', '', null, '2'] },
      [
        { key: 'xm', label: 'Họ tên' },
        { key: 'zybz', label: 'Dấu hiệu đang nằm viện', format: zybzLabel },
        { key: 'ryfs', label: 'Hình thức nhập viện', format: ryfsLabel },
        { key: 'cyfs', label: 'Phương thức ra khu', format: (v) => cyfsLabel(v, null) },
        { key: 'cardtype', label: 'Loại thẻ', format: cardtypeLabel },
        { key: 'ssdm', label: 'Mã phẫu thuật' },
      ],
      defaultFormat,
    );
    expect(rows).toEqual([
      { field: 'Họ tên', value: 'BN' },
      { field: 'Mã phẫu thuật', value: '1, 2' },
    ]);
    // 0 là giá trị thật: dòng vẫn hiện với nhãn.
    expect(
      lookupObjectRows({ zybz: 0 }, [{ key: 'zybz', label: 'Z', format: zybzLabel }], defaultFormat),
    ).toEqual([{ field: 'Z', value: 'Nhập viện mới' }]);
  });

  it('nested lookupNestedRows: khóa rỗng bị bỏ -> DataTable hiện —', () => {
    const rows = lookupNestedRows(
      { ss: [{ ssdm: '1', ssmc: '' }, { ssdm: null, ssmc: '  ' }, { ssdm: '2', ssmc: 'Mổ' }] },
      { key: 'ss', title: 'Phẫu thuật', columns: [
        { key: 'ssdm', label: 'Mã' },
        { key: 'ssmc', label: 'Tên' },
      ] },
    );
    expect(rows).toEqual([{ ssdm: '1' }, { ssdm: '2', ssmc: 'Mổ' }]);
    expect(columnCellText({ key: 'ssmc', label: 'Tên' }, rows[0].ssmc, defaultFormat)).toBe('—');
  });

  it('OrParity nối columnCellText, không gọi thẳng c.format; payload nguyên', () => {
    const src = read('src/components/OrParity.tsx');
    expect(src).toContain('{columnCellText(c, r[c.key], cell)}');
    expect(src).not.toContain('c.format ? c.format(r[c.key])');
    expect(src).toContain('!isEmptyCellValue(v) && typeof v !== \'object\'');
    const client = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(client).toContain('buildParams={(v) => ({ zyh: v.zyh })}');
    // Không còn nhãn ô rỗng lệch trong lib; chữ còn lại là trạng thái rỗng.
    for (const f of ['src/lib/pat-enum-labels.ts', 'src/lib/cyfs-dictionary.ts', 'src/lib/manage-api.ts']) {
      expect(read(f), f).not.toContain("return 'Chưa có dữ liệu'");
      expect(read(f), f).not.toContain(": 'Chưa có dữ liệu'");
    }
  });
});
