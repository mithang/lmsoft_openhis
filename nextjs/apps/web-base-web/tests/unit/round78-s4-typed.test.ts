import { describe, expect, it } from 'vitest';
import { parseBaseEnvelope, SysNationFormSchema } from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { pageClientRows } from '@/lib/client-paging';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { ChargeCategorySchema, MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 78 S4 web-base-web — họ accessor/getter chưa đóng:
 * dữ liệu JSON thật (JSON.parse/Newtonsoft) không bao giờ có
 * thuộc tính accessor, nhưng quét fail-closed bốn client đọc
 * giá trị qua Object.entries/đọc phần tử nên getter được gọi
 * lúc quét rồi zod/caller đọc lại lần nữa: getter đổi giá trị
 * giữa hai lần đọc (khóa bí mật null lúc quét, chuỗi thật lúc
 * parse; total bằng Total lúc quét, lệch lúc parse) hoặc ném
 * lỗi thoát khỏi safeParse thay vì issue fail-closed, và
 * getter có tác dụng phụ vẫn chạy. Envelope-strip/client-
 * paging phía gửi/phân trang cũng gọi getter của caller.
 * Nay mọi thuộc tính accessor (get/set, kể cả không liệt kê/
 * symbol/phần tử mảng/lồng sâu) đều fail-closed trước khi
 * đọc giá trị, getter không được gọi lần nào. Thuộc tính dữ
 * liệu thường (kể cả frozen/không ghi được), []/0/null/false
 * thật và trường lạ passthrough giữ nguyên.
 */

const nationForm = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  CreatorCode: null,
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: null,
  px: 0,
};
const nation = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  zt: null,
  createTime: '2026-01-01 00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};
const moduleRow = { id: 'm1', name: 'Danh mục', zt: '1', px: 0 };
const chargeCategory = {
  dlId: 1,
  dlCode: 'NTP01',
  dlmc: 'Nhóm thu phí mẫu',
  ParentId: 'org-top',
  mzzybz: null,
  py: null,
  px: 0,
  dllb: null,
  fjCode: null,
  fjmc: null,
  mzprintbillcode: null,
  mzprintreportcode: null,
  reportdlcode: null,
  sn: 0,
  OrganizeId: '*',
};

function withGetter<T extends object>(
  base: T,
  key: string,
  values: unknown[],
  descriptor: PropertyDescriptor = {},
): { obj: T; calls: () => number } {
  let calls = 0;
  const obj = { ...base } as Record<string, unknown>;
  Object.defineProperty(obj, key, {
    enumerable: true,
    configurable: true,
    ...descriptor,
    get() {
      const value = values[Math.min(calls, values.length - 1)];
      calls += 1;
      return value;
    },
  });
  return { obj: obj as T, calls: () => calls };
}

describe('vòng 78 S4 accessor/getter fail-closed bốn client', () => {
  it('getter khóa lạ/bí mật đổi giá trị không qua, không được gọi', () => {
    // Khóa bí mật: null lúc quét, chuỗi thật lúc parse lại.
    // base-api/manage đi qua cổng quét input production
    // (parseBaseEnvelope/checkedSchema) vì schema dòng của
    // hai client này chỉ quét output; catalog/baseapi bọc
    // quét input ngay trong schema.
    const baseCases = [
      withGetter(nationForm, 'token', [null, 'x']),
      withGetter(nationForm, 'note', ['a', 'b']),
      withGetter(nationForm, 'mzCode', ['BOY', 'XXX']),
    ];
    for (const { obj, calls } of baseCases) {
      expect(() =>
        parseBaseEnvelope({ code: 10000, data: obj }, SysNationFormSchema),
      ).toThrow();
      expect(calls()).toBe(0);
    }
    // Getter ngay trên envelope (data/code đổi giữa các lần
    // đọc của cổng) cũng fail trước khi đọc giá trị.
    const envGetter = withGetter({ code: 10000 }, 'data', [
      nationForm,
      { ...nationForm, token: 'x' },
    ]);
    expect(() =>
      parseBaseEnvelope(envGetter.obj, SysNationFormSchema),
    ).toThrow();
    expect(envGetter.calls()).toBe(0);

    const manageRow = withGetter({ ypId: 1 }, 'token', [null, 'x']);
    expect(
      MedicinePageSchema.safeParse({ rows: [manageRow.obj], total: 1 })
        .success,
    ).toBe(false);
    expect(manageRow.calls()).toBe(0);
    const manageTop = withGetter({ rows: [] }, 'total', [0, 999]);
    expect(MedicinePageSchema.safeParse(manageTop.obj).success).toBe(false);
    expect(manageTop.calls()).toBe(0);

    const cases = [
      [NationSchema, withGetter(nation, 'token', [null, 'x'])],
      [SysModuleRowSchema, withGetter(moduleRow, 'token', [null, 'x'])],
      // Khóa lạ thường cũng không được là accessor: giá trị
      // passthrough phải là dữ liệu ổn định đã quét.
      [NationSchema, withGetter(nation, 'note', ['a', 'b'])],
      [SysModuleRowSchema, withGetter(moduleRow, 'note', ['a', 'b'])],
      // Trường khai báo là getter: mã danh tính đổi giữa quét/parse.
      [NationSchema, withGetter(nation, 'mzCode', ['BOY', 'XXX'])],
      [SysModuleRowSchema, withGetter(moduleRow, 'id', ['m1', 'm2'])],
    ] as const;
    for (const [schema, { obj, calls }] of cases) {
      expect(schema.safeParse(obj).success).toBe(false);
      expect(calls()).toBe(0);
    }
  });

  it('getter lồng/phần tử mảng/không liệt kê/setter đều fail', () => {
    const nested = withGetter({ note: 'a' }, 'token', [null, 'x']);
    expect(
      NationSchema.safeParse({ ...nation, extra: nested.obj }).success,
    ).toBe(false);
    expect(nested.calls()).toBe(0);

    const rows: unknown[] = [{ id: 'a' }];
    let rowCalls = 0;
    Object.defineProperty(rows, '0', {
      enumerable: true,
      configurable: true,
      get() {
        rowCalls += 1;
        return { id: 'a' };
      },
    });
    expect(NationSchema.safeParse({ ...nation, rows }).success).toBe(false);
    expect(rowCalls).toBe(0);

    const hidden = withGetter(nation, 'note', ['a'], { enumerable: false });
    expect(NationSchema.safeParse(hidden.obj).success).toBe(false);
    expect(hidden.calls()).toBe(0);

    const setterOnly: Record<string, unknown> = { ...nation };
    Object.defineProperty(setterOnly, 'note', {
      enumerable: true,
      configurable: true,
      set() {
        /* setter không dữ liệu */
      },
    });
    expect(NationSchema.safeParse(setterOnly).success).toBe(false);

    const symbolKey = Symbol('note');
    const withSymbol: Record<string | symbol, unknown> = { ...nation };
    let symbolCalls = 0;
    Object.defineProperty(withSymbol, symbolKey, {
      enumerable: true,
      configurable: true,
      get() {
        symbolCalls += 1;
        return 'a';
      },
    });
    expect(NationSchema.safeParse(withSymbol).success).toBe(false);
    expect(symbolCalls).toBe(0);
  });

  it('getter ném lỗi thành issue, không thoát safeParse', () => {
    const obj: Record<string, unknown> = { ...nation };
    Object.defineProperty(obj, 'note', {
      enumerable: true,
      configurable: true,
      get() {
        throw new Error('getter hỏng');
      },
    });
    expect(() => NationSchema.safeParse(obj)).not.toThrow();
    expect(NationSchema.safeParse(obj).success).toBe(false);
  });

  it('dữ liệu thường/frozen/[]/0/null/false giữ nguyên', () => {
    expect(SysNationFormSchema.safeParse(nationForm).success).toBe(true);
    expect(NationSchema.safeParse(nation).success).toBe(true);
    expect(SysModuleRowSchema.safeParse(moduleRow).success).toBe(true);
    expect(ChargeCategorySchema.safeParse(chargeCategory).success).toBe(
      true,
    );
    const frozen = Object.freeze({
      ...nation,
      note: 'thật',
      rows: Object.freeze([]),
      zero: 0,
      flag: false,
      nothing: null,
    });
    const parsed = NationSchema.safeParse(frozen);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.note).toBe('thật');
      expect(parsed.data.rows).toEqual([]);
      expect(parsed.data.zero).toBe(0);
      expect(parsed.data.flag).toBe(false);
      expect(parsed.data.nothing).toBeNull();
    }
  });
});

describe('vòng 78 S4 accessor phía gửi/phân trang', () => {
  it('envelope-strip ném TypeError, không gọi getter', () => {
    const top = withGetter({ Name: 'a' }, 'note', ['a', 'b']);
    expect(() => stripEnvelopeKeys(top.obj)).toThrow(TypeError);
    expect(top.calls()).toBe(0);

    const nested = withGetter({ Name: 'a' }, 'note', ['a']);
    expect(() => stripEnvelopeKeys({ entity: nested.obj })).toThrow(
      TypeError,
    );
    expect(nested.calls()).toBe(0);

    const rows: unknown[] = ['a'];
    let calls = 0;
    Object.defineProperty(rows, '0', {
      enumerable: true,
      configurable: true,
      get() {
        calls += 1;
        return 'a';
      },
    });
    expect(() => stripEnvelopeKeys({ rows })).toThrow(TypeError);
    expect(calls).toBe(0);

    // Dữ liệu thường/[]/0/null/false/Password thật giữ nguyên.
    expect(
      stripEnvelopeKeys({
        Name: 'a',
        Password: 'md5',
        rows: [],
        zero: 0,
        flag: false,
        nothing: null,
      }),
    ).toEqual({
      Name: 'a',
      Password: 'md5',
      rows: [],
      zero: 0,
      flag: false,
      nothing: null,
    });
  });

  it('client-paging ném TypeError, không gọi getter phần tử', () => {
    const rows: Array<{ id: string }> = [{ id: 'a' }];
    let calls = 0;
    Object.defineProperty(rows, '0', {
      enumerable: true,
      configurable: true,
      get() {
        calls += 1;
        return { id: 'a' };
      },
    });
    expect(() => pageClientRows(rows, 1, 20)).toThrow(TypeError);
    expect(calls).toBe(0);
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(pageClientRows([{ id: 'a' }], 1, 20)).toEqual({
      rows: [{ id: 'a' }],
      total: 1,
    });
  });
});
