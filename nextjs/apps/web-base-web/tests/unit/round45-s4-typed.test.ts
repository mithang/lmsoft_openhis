import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/lib/catalog-cell-text';
import { DLLB_LABELS, flagLabel, labelFromMap, zfxzLabel } from '@/lib/code-labels';
import { displayUserName } from '@/lib/display-name';
import { extractCatalogRows } from '@/lib/drug-dictionary';

/**
 * Vòng 45 S4 — review typed-schema/fail-closed (nhãn tra theo mã,
 * tên hiển thị, trích dòng danh mục phía client).
 *
 * Defect thật trước sửa (probe node: `({'1':'x'})['toString']` là
 * hàm kế thừa Object.prototype, `['__proto__']` là object):
 * - labelFromMap/catalogCellText/displayUserName tra Record bằng
 *   khóa do dữ liệu quyết định mà không hasOwn — mã lạ
 *   'toString'/'constructor'/'__proto__' không có trong map vẫn
 *   "khớp" giá trị kế thừa, hàm trả về hàm/object thay vì chuỗi
 *   (vỡ render React hoặc hiện nhãn giả), thay vì giữ nguyên mã
 *   lạ như hợp đồng "mã lạ giữ nguyên mã, không đoán". Các cổng
 *   allowlist/sort cùng cây đã hasOwn (dot-523, users.ts) — ba
 *   điểm tra nhãn này bị sót.
 * - extractCatalogRows dùng Array.every kiểm dòng: every bỏ qua
 *   lỗ mảng thưa nên [,,]/[dòng,,] qua thành danh sách có tổng
 *   giả (length đếm cả lỗ), đúng họ defect orgRowsState/
 *   regAppRowsState đã chốt vòng 18. catalogCellText 'count'
 *   cũng đếm lỗ thành "N mục" giả.
 * Nay khóa kế thừa coi như mã lạ (giữ nguyên mã/tên), nhãn own
 * nhưng không phải chuỗi không trống không che mã thật, mảng
 * thưa fail-closed; nhãn thật, mã lạ thường, []/0 thật giữ nguyên.
 */

const PROTO_KEYS = [
  'toString',
  'constructor',
  '__proto__',
  'hasOwnProperty',
  'valueOf',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  '__defineGetter__',
];

describe('vòng 45 S4 labelFromMap không khớp khóa kế thừa', () => {
  it('mã lạ trùng tên Object.prototype giữ nguyên mã, trả chuỗi', () => {
    for (const code of PROTO_KEYS) {
      const out = labelFromMap(code, DLLB_LABELS);
      expect(typeof out, code).toBe('string');
      expect(out, code).toBe(code);
      expect(zfxzLabel(code), code).toBe(code);
    }
    // Đệm trắng vẫn trim rồi giữ mã đã trim như mã lạ thường.
    expect(labelFromMap('  toString  ', DLLB_LABELS)).toBe('toString');
  });

  it('nhãn thật giữ nguyên; mã lạ thường/rỗng giữ hợp đồng cũ', () => {
    expect(labelFromMap('1', DLLB_LABELS)).toBe('Thuốc');
    expect(labelFromMap(2, DLLB_LABELS)).toBe('Hạng mục điều trị');
    expect(labelFromMap('99', DLLB_LABELS)).toBe('99');
    expect(labelFromMap('', DLLB_LABELS)).toBe('—');
    expect(labelFromMap(null, DLLB_LABELS)).toBe('—');
    expect(flagLabel('toString', 'Không', 'Có')).toBe('toString');
  });

  it('nhãn own hỏng (không phải chuỗi/rỗng) không che mã thật', () => {
    const bad = {
      '1': '',
      '2': 42,
      '3': null,
      '4': { label: 'giả' },
    } as unknown as Record<string, string>;
    expect(labelFromMap('1', bad)).toBe('1');
    expect(labelFromMap('2', bad)).toBe('2');
    expect(labelFromMap('3', bad)).toBe('3');
    expect(labelFromMap('4', bad)).toBe('4');
    // Nhãn own đúng tên prototype vẫn là nhãn thật khi khai tường minh.
    expect(labelFromMap('toString', { toString: 'Nhãn thật' })).toBe('Nhãn thật');
  });
});

describe('vòng 45 S4 catalogCellText valueLabels không khớp khóa kế thừa', () => {
  const labels = { '1': 'Đang dùng', '0': 'Ngừng dùng' };

  it('mã lạ trùng tên Object.prototype giữ nguyên mã, trả chuỗi', () => {
    for (const code of PROTO_KEYS) {
      const out = catalogCellText(code, 'text', labels, 'zt');
      expect(typeof out, code).toBe('string');
      expect(out, code).toBe(code);
    }
  });

  it('nhãn thật/mã lạ thường/rỗng thật giữ nguyên', () => {
    expect(catalogCellText('1', 'text', labels, 'zt')).toBe('Đang dùng');
    expect(catalogCellText(0, 'text', labels, 'zt')).toBe('Ngừng dùng');
    expect(catalogCellText('9', 'text', labels, 'zt')).toBe('9');
    expect(catalogCellText('', 'text', labels, 'zt')).toBe('—');
    expect(catalogCellText(null, 'text', labels, 'zt')).toBe('—');
  });

  it('nhãn own hỏng không che mã; nhãn own tên prototype khai thật vẫn dùng', () => {
    const bad = { '1': '', '2': 42 } as unknown as Record<string, string>;
    expect(catalogCellText('1', 'text', bad, 'zt')).toBe('1');
    expect(catalogCellText('2', 'text', bad, 'zt')).toBe('2');
    expect(catalogCellText('toString', 'text', { toString: 'Nhãn thật' })).toBe(
      'Nhãn thật',
    );
  });

  it('count/keys mảng thưa không đếm lỗ thành tổng giả', () => {
    const sparse = [{ code: 'A' }, , { code: 'B' }] as unknown[];
    expect(catalogCellText(sparse, 'count')).toBe('—');
    expect(catalogCellText(sparse, 'keys')).toBe('—');
    expect(catalogCellText(new Array(3), 'count')).toBe('—');
    // Mảng đặc thật giữ nguyên, [] thật là 0 mục thật.
    expect(catalogCellText([{ code: 'A' }, { code: 'B' }], 'count')).toBe('2 mục');
    expect(catalogCellText([], 'count')).toBe('0 mục');
    expect(catalogCellText([{ code: 'A' }], 'keys')).toBe('A');
  });
});

describe('vòng 45 S4 displayUserName không khớp khóa kế thừa', () => {
  it('tên trùng khóa prototype giữ nguyên văn, trả chuỗi', () => {
    for (const name of ['Constructor', 'ToString', '__proto__', 'HasOwnProperty']) {
      const out = displayUserName(name);
      expect(typeof out, name).toBe('string');
      expect(out, name).toBe(name);
    }
  });

  it('vai trò đã biết vẫn có dấu; tên thật/rỗng giữ nguyên', () => {
    expect(displayUserName('Quan tri vien')).toBe('Quản trị viên');
    expect(displayUserName('Quản trị viên')).toBe('Quản trị viên');
    expect(displayUserName('Nguyễn Văn A')).toBe('Nguyễn Văn A');
    expect(displayUserName('')).toBe('');
    expect(displayUserName(null)).toBe('');
    expect(displayUserName(undefined)).toBe('');
  });
});

describe('vòng 45 S4 extractCatalogRows mảng thưa fail-closed', () => {
  it('mảng trần có lỗ -> null, không tổng giả', () => {
    expect(extractCatalogRows({ ok: true, data: new Array(2) })).toBeNull();
    const sparse = [{ code: 'A' }, , { code: 'B' }];
    expect(extractCatalogRows({ ok: true, data: sparse, total: 3 })).toBeNull();
    expect(extractCatalogRows({ ok: true, data: sparse })).toBeNull();
  });

  it('dạng phân trang rows có lỗ -> null', () => {
    const sparse = [{ code: 'A' }, ,];
    expect(
      extractCatalogRows({
        ok: true,
        data: { rows: sparse, total: 2, records: 2, page: 1 },
      }),
    ).toBeNull();
  });

  it('[] thật, tổng 0 thật và dòng thật giữ nguyên', () => {
    expect(extractCatalogRows({ ok: true, data: [], total: 0 })).toEqual([]);
    expect(
      extractCatalogRows({ ok: true, data: { rows: [], total: 0, records: 0, page: 1 } }),
    ).toEqual([]);
    const rows = [{ code: 'A' }, { code: 'B' }];
    expect(extractCatalogRows({ ok: true, data: rows, total: 2 })).toEqual(rows);
    expect(
      extractCatalogRows({
        ok: true,
        data: { rows, total: 5, records: 5, page: 2 },
      }),
    ).toEqual(rows);
  });
});
