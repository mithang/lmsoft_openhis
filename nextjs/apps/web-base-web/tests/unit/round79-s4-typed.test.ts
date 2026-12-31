import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  BaseApiError,
  parseBaseEnvelope,
  SysNationFormSchema,
} from '@/lib/base-api';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { ChargeCategorySchema, MedicinePageSchema } from '@/lib/manage-api';

/**
 * Vòng 79 S4 web-base-web — residual Proxy của chốt
 * descriptor vòng 78: trap getOwnPropertyDescriptor khai
 * descriptor dữ liệu hiền (token=null, total=0, data/code
 * đúng) trong khi trap get trả bí mật/tổng/mã khác ở lần
 * đọc của zod/cổng envelope, ownKeys giấu khóa bí mật,
 * getPrototypeOf giả đối tượng thuần, revoked/trap ném lỗi
 * thoát safeParse thành TypeError lạ. Dữ liệu JSON thật
 * (JSON.parse/Newtonsoft) không bao giờ là Proxy và bốn
 * client BFF chạy Node nên nay chốt types.isProxy trước
 * mọi trap dữ liệu/descriptor — trap dữ liệu không chạy, kể cả
 * Proxy nhất quán. Plain/frozen và []/0/null/false thật
 * giữ nguyên.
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

/** Proxy khai descriptor dữ liệu `descriptorValue` cho `key`
 * nhưng trap get trả lần lượt `getValues` — đúng residual
 * vòng 78 (quét thấy null/0, zod đọc lại thấy bí mật/tổng). */
function lyingProxy<T extends object>(
  base: T,
  key: string,
  descriptorValue: unknown,
  getValues: unknown[],
): { obj: T; calls: () => number } {
  let calls = 0;
  const obj = new Proxy(
    { ...base } as Record<string, unknown>,
    {
      getOwnPropertyDescriptor(target, prop) {
        if (prop === key) {
          calls += 1;
          return {
            value: descriptorValue,
            writable: true,
            enumerable: true,
            configurable: true,
          };
        }
        return Reflect.getOwnPropertyDescriptor(target, prop);
      },
      get(target, prop, receiver) {
        if (prop === key) {
          const value = getValues[Math.min(calls, getValues.length - 1)];
          calls += 1;
          return value;
        }
        return Reflect.get(target, prop, receiver);
      },
    },
  );
  return { obj: obj as T, calls: () => calls };
}

describe('vòng 79 S4 Proxy giả descriptor fail-closed bốn client', () => {
  it('base-api: dòng/envelope/busData Proxy đều ném BAD_SCHEMA, trap không chạy', () => {
    const rowCases = [
      lyingProxy(nationForm, 'token', null, [null, 'x']),
      lyingProxy(nationForm, 'mzCode', 'BOY', ['BOY', 'XXX']),
      lyingProxy(nationForm, 'note', 'a', ['a', 'b']),
    ];
    for (const { obj, calls } of rowCases) {
      expect(() =>
        parseBaseEnvelope({ code: 10000, data: obj }, SysNationFormSchema),
      ).toThrow(BaseApiError);
      expect(calls()).toBe(0);
    }

    const envData = lyingProxy({ code: 10000, data: nationForm }, 'data', nationForm, [
      nationForm,
      { ...nationForm, token: 'x' },
    ]);
    expect(() => parseBaseEnvelope(envData.obj, SysNationFormSchema)).toThrow(
      BaseApiError,
    );
    expect(envData.calls()).toBe(0);

    const envCode = lyingProxy({ code: 10000, data: nationForm }, 'code', 10000, [
      10000,
      40004,
    ]);
    expect(() => parseBaseEnvelope(envCode.obj, SysNationFormSchema)).toThrow(
      BaseApiError,
    );
    expect(envCode.calls()).toBe(0);

    const busData = lyingProxy(
      { code: 10000, data: nationForm },
      'data',
      nationForm,
      [nationForm, { ...nationForm, token: 'x' }],
    );
    expect(() =>
      parseBaseEnvelope(
        { httpStatus: 200, busData: busData.obj },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
    expect(busData.calls()).toBe(0);

    // Revoked envelope/data: BAD_SCHEMA, không TypeError lạ
    // thoát từ Array.isArray/getOwnPropertyDescriptors.
    const revokedEnv = Proxy.revocable({ code: 10000, data: nationForm }, {});
    revokedEnv.revoke();
    expect(() =>
      parseBaseEnvelope(revokedEnv.proxy, SysNationFormSchema),
    ).toThrow(BaseApiError);
    const revokedData = Proxy.revocable({ ...nationForm }, {});
    revokedData.revoke();
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: revokedData.proxy },
        SysNationFormSchema,
      ),
    ).toThrow(BaseApiError);
  });

  it('manage/catalog/baseapi: Proxy khóa bí mật/tổng/mảng/lồng đều fail, trap không chạy', () => {
    const manageRow = lyingProxy({ ypId: 1 }, 'token', null, [null, 'x']);
    expect(
      MedicinePageSchema.safeParse({ rows: [manageRow.obj], total: 1 }).success,
    ).toBe(false);
    expect(manageRow.calls()).toBe(0);

    const manageTop = lyingProxy({ rows: [], total: 0 }, 'total', 0, [0, 999]);
    expect(MedicinePageSchema.safeParse(manageTop.obj).success).toBe(false);
    expect(manageTop.calls()).toBe(0);

    // Mảng rows là Proxy (dù nhất quán) cũng không phải JSON.
    expect(
      MedicinePageSchema.safeParse({
        rows: new Proxy([{ ypId: 1 }], {}),
        total: 1,
      }).success,
    ).toBe(false);

    const cases = [
      [NationSchema, lyingProxy(nation, 'token', null, [null, 'x'])],
      [SysModuleRowSchema, lyingProxy(moduleRow, 'token', null, [null, 'x'])],
      [NationSchema, lyingProxy(nation, 'mzCode', 'BOY', ['BOY', 'XXX'])],
      [SysModuleRowSchema, lyingProxy(moduleRow, 'id', 'm1', ['m1', 'm2'])],
      // Proxy nhất quán nguyên vẹn cũng fail: JSON thật không
      // bao giờ là Proxy nên không có ca hợp lệ nào bị chặn oan.
      [NationSchema, { obj: new Proxy({ ...nation }, {}), calls: () => 0 }],
    ] as const;
    for (const [schema, { obj, calls }] of cases) {
      expect(schema.safeParse(obj).success).toBe(false);
      expect(calls()).toBe(0);
    }

    // Lồng sâu: extra là Proxy, phần tử mảng là Proxy, mảng
    // là Proxy — quét đệ quy chốt từng nút trước trap.
    const nested = lyingProxy({ note: 'a' }, 'token', null, [null, 'x']);
    expect(NationSchema.safeParse({ ...nation, extra: nested.obj }).success).toBe(
      false,
    );
    expect(nested.calls()).toBe(0);
    expect(
      NationSchema.safeParse({
        ...nation,
        rows: [new Proxy({ id: 'a' }, {})],
      }).success,
    ).toBe(false);
    expect(
      NationSchema.safeParse({ ...nation, rows: new Proxy([{ id: 'a' }], {}) })
        .success,
    ).toBe(false);
  });

  it('ownKeys giấu khóa/getPrototypeOf giả/trap ném/revoked thành issue, không thoát safeParse', () => {
    let trapCalls = 0;
    const hiding = new Proxy(
      { ...nation, token: 'x' },
      {
        ownKeys(target) {
          trapCalls += 1;
          return Reflect.ownKeys(target).filter((k) => k !== 'token');
        },
        get(target, prop, receiver) {
          // zod tự đọc 'then' để kiểm thenable trước transform;
          // chỉ đếm trap chạm dữ liệu thật.
          if (prop !== 'then') trapCalls += 1;
          return Reflect.get(target, prop, receiver);
        },
      },
    );
    expect(NationSchema.safeParse(hiding).success).toBe(false);
    expect(trapCalls).toBe(0);

    class FakeRow {
      mzId = 0;
    }
    const fakePlain = new Proxy(new FakeRow(), {
      getPrototypeOf() {
        trapCalls += 1;
        return Object.prototype;
      },
    });
    // Lồng trong object thường để zod không tự gọi trap
    // getPrototypeOf lúc phân loại input cấp ngoài; quét
    // chốt isProxy trước kiểm prototype nên trap không chạy.
    expect(
      NationSchema.safeParse({ ...nation, extra: fakePlain }).success,
    ).toBe(false);
    expect(trapCalls).toBe(0);

    const throwing = new Proxy(
      { ...nation },
      {
        ownKeys() {
          trapCalls += 1;
          throw new Error('trap hỏng');
        },
        getOwnPropertyDescriptor() {
          trapCalls += 1;
          throw new Error('trap hỏng');
        },
      },
    );
    expect(() => NationSchema.safeParse(throwing)).not.toThrow();
    expect(NationSchema.safeParse(throwing).success).toBe(false);
    expect(trapCalls).toBe(0);

    const revoked = Proxy.revocable({ ...nation }, {});
    revoked.revoke();
    // Lồng trong object/mảng thường: quét input chốt isProxy
    // thành issue, pipe không chạy nên zod không chạm revoked.
    expect(() =>
      NationSchema.safeParse({ ...nation, extra: revoked.proxy }),
    ).not.toThrow();
    expect(
      NationSchema.safeParse({ ...nation, extra: revoked.proxy }).success,
    ).toBe(false);
    expect(
      MedicinePageSchema.safeParse({ rows: revoked.proxy, total: 0 }).success,
    ).toBe(false);
    // Revoked ngay cấp ngoài cùng ném TypeError trong chính
    // zod pipeline (getParsedType/Array.isArray) trước khi
    // bất kỳ code schema nào chạy — vẫn fail-closed (không
    // qua thành dữ liệu), và cổng production parseBaseEnvelope
    // chốt isProxy trước zod nên ném BAD_SCHEMA (kiểm ở trên).
    expect(() => NationSchema.safeParse(revoked.proxy)).toThrow(TypeError);
  });

  it('dữ liệu thường/frozen/[]/0/null/false giữ nguyên', () => {
    expect(SysNationFormSchema.safeParse(nationForm).success).toBe(true);
    expect(NationSchema.safeParse(nation).success).toBe(true);
    expect(SysModuleRowSchema.safeParse(moduleRow).success).toBe(true);
    expect(ChargeCategorySchema.safeParse(chargeCategory).success).toBe(true);
    expect(MedicinePageSchema.safeParse({ rows: [], total: 0 }).success).toBe(
      true,
    );
    expect(
      parseBaseEnvelope({ code: 10000, data: nationForm }, SysNationFormSchema),
    ).toEqual(nationForm);
    expect(parseBaseEnvelope({ code: 10000, data: null }, z.unknown())).toBeNull();
    expect(parseBaseEnvelope({ code: 10000, data: 0 }, z.number())).toBe(0);
    expect(parseBaseEnvelope({ code: 10000, data: [] }, z.array(z.unknown()))).toEqual(
      [],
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

describe('vòng 79 S4 Proxy phía gửi envelope-strip', () => {
  it('Proxy cấp ngoài/lồng/mảng/revoked ném TypeError, trap không chạy', () => {
    const top = lyingProxy({ Name: 'a', note: 'a' }, 'note', 'a', ['a', 'b']);
    expect(() => stripEnvelopeKeys(top.obj)).toThrow(TypeError);
    expect(top.calls()).toBe(0);

    const nested = lyingProxy({ Name: 'a', note: 'a' }, 'note', 'a', ['a', 'b']);
    expect(() => stripEnvelopeKeys({ entity: nested.obj })).toThrow(TypeError);
    expect(nested.calls()).toBe(0);

    expect(() => stripEnvelopeKeys({ rows: new Proxy(['a'], {}) })).toThrow(
      TypeError,
    );
    expect(() =>
      stripEnvelopeKeys({ rows: [new Proxy({ id: 'a' }, {})] }),
    ).toThrow(TypeError);

    const revoked = Proxy.revocable({ Name: 'a' }, {});
    revoked.revoke();
    expect(() => stripEnvelopeKeys(revoked.proxy)).toThrow(TypeError);
    expect(() => stripEnvelopeKeys({ entity: revoked.proxy })).toThrow(TypeError);
  });

  it('dữ liệu thường/frozen/[]/0/null/false/Password thật giữ nguyên', () => {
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
    expect(
      stripEnvelopeKeys(Object.freeze({ Name: 'a', rows: Object.freeze([]) })),
    ).toEqual({ Name: 'a', rows: [] });
  });
});
