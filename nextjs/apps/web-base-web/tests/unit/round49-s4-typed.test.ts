import { describe, expect, it } from 'vitest';
import { parseChargeCategoryRows } from '@/lib/charge-category-rows';

/**
 * Vòng 49 S4: typed schema fail-closed cho payload nhóm thu phí
 * phía client. Trước đây parseChargeCategoryRows chỉ kiểm tra
 * mảng object nên dòng {}/field sai kiểu vẫn đếm là nhóm thật
 * (hiển thị "—"), trùng dlCode/dlId làm danh tính mơ hồ.
 * Hợp đồng đối chiếu: đầu ra ChargeCategorySchema phía máy chủ
 * (nullableStr -> chuỗi/null/thiếu, nullableNum -> số hữu hạn/
 * null/thiếu, .passthrough() giữ field lạ) và SysChargeCategoryVO
 * gốc (dlId khóa chính identity, dlCode mã lọc hạng mục).
 */
const ERR = 'Dữ liệu nhóm thu phí không hợp lệ';

describe('round49 S4 parseChargeCategoryRows typed fail-closed', () => {
  it('dòng đầy đủ đúng kiểu giữ nguyên, kể cả field lạ passthrough', () => {
    const rows = [
      {
        dlId: 1,
        dlCode: '04',
        dlmc: 'Phí xét nghiệm',
        ParentId: null,
        mzzybz: '0',
        py: 'FXY',
        px: 2,
        dllb: null,
        fjCode: '03',
        fjmc: null,
        mzprintbillcode: '04',
        mzprintreportcode: '04',
        reportdlcode: null,
        sn: 1.5,
        OrganizeId: 'org-1',
        truongLaTuPassthrough: { giu: true },
      },
      { dlId: 2, dlCode: '05', dlmc: null },
    ];
    expect(parseChargeCategoryRows(rows)).toEqual(rows);
  });

  it('[] thật và field thiếu/null/undefined vẫn hợp lệ', () => {
    expect(parseChargeCategoryRows([])).toEqual([]);
    const rows = [{ dlCode: '04' }, { dlCode: null, dlId: null, py: undefined }, {}];
    expect(parseChargeCategoryRows(rows)).toEqual(rows);
  });

  it('data không phải mảng -> ném lỗi, không [] giả', () => {
    for (const bad of [undefined, null, {}, { rows: [] }, '04', 0, true]) {
      expect(() => parseChargeCategoryRows(bad), String(bad)).toThrow(ERR);
    }
  });

  it('mảng thưa có lỗ hoặc gắn thuộc tính riêng -> ném lỗi', () => {
    const sparse: unknown[] = [];
    sparse[1] = { dlCode: '04' };
    expect(() => parseChargeCategoryRows(sparse)).toThrow(ERR);
    const extra = [{ dlCode: '04' }] as unknown[] & { count?: number };
    extra.count = 1;
    expect(() => parseChargeCategoryRows(extra)).toThrow(ERR);
  });

  it('dòng không phải bản ghi thuần -> ném lỗi', () => {
    class Row {
      dlCode = '04';
    }
    const inherited = Object.create({ dlCode: '04' }) as object;
    for (const bad of [
      [null],
      ['04'],
      [42],
      [true],
      [[{ dlCode: '04' }]],
      [new Date(0)],
      [new Row()],
      [inherited],
      [{ dlCode: '04' }, null],
    ]) {
      expect(() => parseChargeCategoryRows(bad)).toThrow(ERR);
    }
    // Bản ghi không prototype (JSON tương đương) vẫn hợp lệ.
    const nullProto = Object.assign(Object.create(null) as object, { dlCode: '04' });
    expect(parseChargeCategoryRows([nullProto])).toHaveLength(1);
  });

  it('field chuỗi sai kiểu -> ném lỗi thay vì hiển thị "—" mà vẫn đếm dòng', () => {
    for (const field of [
      'dlCode',
      'dlmc',
      'ParentId',
      'mzzybz',
      'py',
      'fjCode',
      'fjmc',
      'mzprintbillcode',
      'mzprintreportcode',
      'reportdlcode',
      'OrganizeId',
    ]) {
      for (const v of [42, true, {}, [], Number.NaN]) {
        expect(
          () => parseChargeCategoryRows([{ dlCode: '04', [field]: v }]),
          `${field}=${String(v)}`,
        ).toThrow(ERR);
      }
    }
  });

  it('field số sai kiểu hoặc không hữu hạn -> ném lỗi', () => {
    for (const field of ['dlId', 'px', 'dllb', 'sn']) {
      for (const v of ['1', true, {}, [], Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(
          () => parseChargeCategoryRows([{ dlCode: '04', [field]: v }]),
          `${field}=${String(v)}`,
        ).toThrow(ERR);
      }
    }
  });

  it('trùng dlCode (kể cả đệm khoảng trắng) -> ném lỗi danh tính mơ hồ', () => {
    expect(() =>
      parseChargeCategoryRows([{ dlCode: '04' }, { dlCode: ' 04 ' }]),
    ).toThrow(ERR);
    // Mã trống/null lặp lại không phải danh tính, giữ hợp đồng cũ.
    expect(
      parseChargeCategoryRows([{ dlCode: '' }, { dlCode: null }, {}]),
    ).toHaveLength(3);
  });

  it('trùng dlId khóa chính -> ném lỗi; dlId thiếu/null không tính trùng', () => {
    expect(() =>
      parseChargeCategoryRows([
        { dlId: 7, dlCode: '04' },
        { dlId: 7, dlCode: '05' },
      ]),
    ).toThrow(ERR);
    expect(
      parseChargeCategoryRows([{ dlId: null }, {}, { dlId: 0, dlCode: '04' }]),
    ).toHaveLength(3);
  });

  it('dlCode dạng chữ Infinity/NaN -> ném lỗi, không làm khóa lọc giả', () => {
    for (const code of ['Infinity', '-Infinity', '+NaN', ' NaN ']) {
      expect(() => parseChargeCategoryRows([{ dlCode: code }]), code).toThrow(ERR);
    }
    // Tên/mã phiên âm chứa chữ tương tự không phải danh tính, giữ nguyên.
    expect(
      parseChargeCategoryRows([{ dlCode: '04', dlmc: 'NaN', py: 'Infinity' }]),
    ).toHaveLength(1);
  });
});
