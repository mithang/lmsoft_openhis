import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { buildBaseEnvelope, parseBaseEnvelope } from '@/lib/base-api';
import {
  ChargeCategorySchema,
  filterDiagnoseByKeyword,
  paginateDiagnose,
  pickChargeItemByCode,
  pickMedicineByCode,
  typedRows,
  type HisDiagnose,
} from '@/lib/manage-api';
import { catalogOk, filterByOrg, NationSchema } from '@/lib/catalog';

/**
 * Vòng 70 S4 web-base-web — typed fail-closed tiếp nối vòng 69:
 * quét khóa bí mật/prototype ở bốn client (baseapi/base-api/
 * manage-api/catalog) còn exact-match với khóa prototype và
 * hậu tố với khóa bí mật nên biến thể tiền tố (tokenValue,
 * secretValue, authorizationHeader, accessKeyId…) và biến thể
 * prototype (Constructor, __defineGetter__, đệm khoảng trắng)
 * vẫn lọt passthrough; khóa symbol/không liệt kê bị bỏ lặng
 * thành thiếu giả; nguyên vượt safe-integer mất chính xác
 * thành mã/tổng giả. envelope-strip chưa chuẩn hóa khoảng
 * trắng/dấu chấm nên "access token"/"identity.sig" đi nguyên
 * văn upstream. json-body chưa chốt khóa trùng khác
 * hoa-thường (mơ hồ khi .NET bind, residual vòng 69) và số
 * thập phân tràn dưới 1e-999 thành 0 giả; đường response
 * HOSP.API (postBase res.json) chưa quét khóa JSON trùng
 * exact nên {"code":10000,"code":40004} bị nuốt lặng.
 * paginateDiagnose/filterDiagnoseByKeyword/pick*ByCode/
 * catalogOk/filterByOrg nhận NaN/Infinity/mảng thưa/trùng mã/
 * extra ghi đè total thành tổng/rỗng giả. Giữ []/0/null/false
 * thật, tokenType là nhãn loại, mustChangePassword, trang
 * vượt cuối rỗng + total thật, mã không khớp null thật.
 */

const enc = (s: string) => new TextEncoder().encode(s);
function streamRequest(text: string) {
  return {
    headers: new Headers(),
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(enc(text));
        controller.close();
      },
    }),
  };
}

const nationRow = {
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

describe('vòng 70 S4 quét khóa bí mật/prototype bốn client', () => {
  it('biến thể tiền tố bí mật và prototype fail ở baseapi/manage/catalog', () => {
    for (const bad of [
      { tokenValue: 'x' },
      { secretValue: 'x' },
      { authorizationHeader: 'x' },
      { accessKeyId: 'x' },
      { apiKeyValue: 'x' },
      { cookieValue: 'x' },
      { sessionKey: 'x' },
      { credentials: 'x' },
      { Constructor: { prototype: 1 } },
      { __defineGetter__: 'x' },
      { ' __proto__ ': { polluted: 1 } },
      { nested: [{ tokenValue: 'x' }] },
    ]) {
      expect(
        SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...bad })
          .success,
      ).toBe(false);
      expect(ChargeCategorySchema.safeParse({ ...bad }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, ...bad }).success).toBe(
        false,
      );
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('base-api envelope data chứa biến thể bí mật/prototype bị từ chối', () => {
    for (const data of [
      { tokenValue: 'x' },
      { Constructor: 1 },
      { nested: { secretValue: 'x' } },
    ]) {
      expect(() =>
        parseBaseEnvelope(
          { code: 10000, data },
          z.object({}).passthrough(),
        ),
      ).toThrow();
    }
    // token cấp ngoài hợp lệ (GetToken) và 0/null/[] thật giữ nguyên.
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { token: 'abc', keep: 0, none: null, empty: [] } },
        z.object({}).passthrough(),
      ),
    ).toEqual({ token: 'abc', keep: 0, none: null, empty: [] });
  });

  it('khóa symbol/không liệt kê và nguyên vượt safe-integer fail, 0/null thật qua', () => {
    // Đường thật typedRows/callManage quét input trước parse
    // nên khóa symbol/không liệt kê bị chốt ở tầng mảng.
    const symbolRow: Record<string, unknown> = { dlCode: 'A' };
    symbolRow[Symbol('s') as unknown as string] = 'x';
    expect(typedRows(ChargeCategorySchema).safeParse([symbolRow]).success).toBe(
      false,
    );
    const hidden: Record<string, unknown> = { dlCode: 'A' };
    Object.defineProperty(hidden, 'note', { value: 'x', enumerable: false });
    expect(typedRows(ChargeCategorySchema).safeParse([hidden]).success).toBe(
      false,
    );
    expect(
      ChargeCategorySchema.safeParse({ dlCode: 'A', extra: 9007199254740993 })
        .success,
    ).toBe(false);
    expect(
      ChargeCategorySchema.safeParse({ dlCode: 'A', dlId: 0, px: null })
        .success,
    ).toBe(true);
  });

  it('tokenType nhãn loại và mustChangePassword bool thật không bị coi bí mật', () => {
    expect(
      ChargeCategorySchema.safeParse({
        dlCode: 'A',
        tokenType: 'base.api',
        mustChangePassword: false,
      }).success,
    ).toBe(true);
  });
});

describe('vòng 70 S4 envelope-strip chuẩn hóa khoảng trắng/dấu chấm', () => {
  it('cắt "access token"/identity.sig/tokenValue, giữ Password/0/null/[]', () => {
    expect(
      stripEnvelopeKeys({
        Password: 'md5-that',
        'access token': 'x',
        'identity.sig': 'x',
        ' organize id ': 'x',
        tokenValue: 'x',
        secretValue: 'x',
        credentials: 'x',
        keep: 0,
        none: null,
        empty: [] as unknown[],
      }),
    ).toEqual({ Password: 'md5-that', keep: 0, none: null, empty: [] });
  });

  it('nguyên vượt safe-integer trong Data ném thay vì mã mất chính xác', () => {
    expect(() => stripEnvelopeKeys({ id: 9007199254740993 })).toThrow(
      TypeError,
    );
    expect(stripEnvelopeKeys({ id: 9007199254740991, zero: 0 })).toEqual({
      id: 9007199254740991,
      zero: 0,
    });
  });
});

describe('vòng 70 S4 json-body khóa trùng hoa-thường và tràn dưới', () => {
  it('khóa trùng khác hoa-thường invalid, khóa anh em và 0/null/[] qua', async () => {
    await expect(
      readJsonBody(streamRequest('{"Name":"a","name":"b"}'), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest('{"x":{"Id":1,"id":2}}'), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest('{"a":0,"b":null,"c":[],"d":{"A":1}}'), 1024),
    ).resolves.toEqual({ ok: true, value: { a: 0, b: null, c: [], d: { A: 1 } } });
  });

  it('1e-999 thành 0 giả là invalid, 0 và số nhỏ thật qua', async () => {
    await expect(
      readJsonBody(streamRequest('{"a":1e-999}'), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest('{"a":0,"b":1e-300,"c":-0.5}'), 1024),
    ).resolves.toEqual({ ok: true, value: { a: 0, b: 1e-300, c: -0.5 } });
  });

  it('hasDuplicateJsonKeys chốt trùng exact cho đường response upstream', async () => {
    const mod = (await import('@/lib/json-body')) as Record<string, unknown>;
    const hasDuplicateJsonKeys = mod.hasDuplicateJsonKeys as (
      text: string,
    ) => boolean;
    expect(typeof hasDuplicateJsonKeys).toBe('function');
    expect(hasDuplicateJsonKeys('{"code":10000,"code":40004}')).toBe(true);
    expect(hasDuplicateJsonKeys('{"x":{"a":1,"\\u0061":2}}')).toBe(true);
    // Hai biến thể hoa-thường cùng tồn tại hợp lệ ở response
    // operator (userId/UserId) nên đường upstream chỉ chốt exact.
    expect(hasDuplicateJsonKeys('{"userId":"1","UserId":"1"}')).toBe(false);
    expect(hasDuplicateJsonKeys('{"a":9007199254740993,"b":[]}')).toBe(false);
  });
});

describe('vòng 70 S4 buildBaseEnvelope khóa biến thể', () => {
  it('cắt organize_id/" token "/Constructor khỏi payload, giữ trường thật', () => {
    const env = buildBaseEnvelope(
      {
        organize_id: 'org-gia',
        ' token ': 'x',
        Constructor: { prototype: 1 },
        keyword: 'khoa',
        page: 0,
      },
      'token-that',
      { userCode: '000000', userName: 'Quan tri' },
      'org-that',
      new Date('2026-01-01T00:00:00Z'),
      'Organize_GetGridJson',
    );
    expect(env.OrganizeId).toBe('org-that');
    expect(env.Token).toBe('token-that');
    expect(env.keyword).toBe('khoa');
    expect(env.page).toBe(0);
    expect('organize_id' in env).toBe(false);
    expect(' token ' in env).toBe(false);
    expect('Constructor' in env).toBe(false);
  });
});

describe('vòng 70 S4 manage-api tổng/trùng mã', () => {
  const rows = [
    { ZDDM: 'A01', ZDMC: 'Benh A', ZDDM_ICD10: 'A01' },
    { ZDDM: 'B02', ZDMC: 'Benh B', ZDDM_ICD10: 'B02' },
    { ZDDM: 'C03', ZDMC: null, ZDDM_ICD10: null },
  ] as HisDiagnose[];

  it('paginateDiagnose NaN/Infinity/lẻ/mảng thưa ném, []/0 và vượt cuối thật', () => {
    for (const [page, size] of [
      [Number.NaN, 15],
      [1, Number.POSITIVE_INFINITY],
      [0, 15],
      [1.5, 15],
      [1, 0],
    ]) {
      expect(() => paginateDiagnose(rows, page, size)).toThrow(TypeError);
    }
    expect(() =>
      paginateDiagnose([rows[0], , rows[2]] as HisDiagnose[], 1, 15),
    ).toThrow(TypeError);
    expect(paginateDiagnose([], 1, 15)).toEqual({ data: [], total: 0, count: 0 });
    expect(paginateDiagnose(rows, 9, 2)).toEqual({ data: [], total: 3, count: 0 });
    expect(paginateDiagnose(rows, 2, 2).data).toEqual([rows[2]]);
  });

  it('filterDiagnoseByKeyword sai shape ném, keyword rỗng giữ đủ danh sách', () => {
    expect(() =>
      filterDiagnoseByKeyword('abc' as unknown as HisDiagnose[], ''),
    ).toThrow(TypeError);
    expect(() =>
      filterDiagnoseByKeyword(rows, 5 as unknown as string),
    ).toThrow(TypeError);
    expect(filterDiagnoseByKeyword(rows, '  ')).toEqual(rows);
    expect(filterDiagnoseByKeyword([], 'a')).toEqual([]);
  });

  it('pick*ByCode trùng mã (kể cả hoa-thường/đệm trắng) ném, không khớp null thật', () => {
    const meds = [
      { ypCode: 'YP01', ypmc: 'Thuoc A' },
      { ypCode: ' yp01 ', ypmc: 'Thuoc B' },
    ] as never[];
    expect(() => pickMedicineByCode(meds, 'YP01')).toThrow(TypeError);
    const items = [
      { sfxmCode: 'SF01' },
      { sfxmCode: 'SF01' },
    ] as never[];
    expect(() => pickChargeItemByCode(items, 'SF01')).toThrow(TypeError);
    expect(pickMedicineByCode(meds, 'KHONG-CO')).toBeNull();
    expect(pickMedicineByCode([], 'YP01')).toBeNull();
    expect(pickChargeItemByCode([], '  ')).toBeNull();
  });
});

describe('vòng 70 S4 catalog tổng giả', () => {
  it('catalogOk extra không ghi đè total/ok/data, mảng thưa ném, [] tổng 0 thật', async () => {
    const res = catalogOk([{ id: 1 }], 'GetsysNationList', {
      total: 999,
      ok: false,
      data: [],
      note: 'giu',
    });
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.total).toBe(1);
    expect(body.data).toEqual([{ id: 1 }]);
    expect(body.note).toBe('giu');
    expect(() =>
      catalogOk([{ id: 1 }, , { id: 3 }] as unknown[], 'X'),
    ).toThrow(TypeError);
    const empty = (await catalogOk([], 'X').json()) as Record<string, unknown>;
    expect(empty.total).toBe(0);
    expect(empty.data).toEqual([]);
  });

  it('filterByOrg sai shape ném, org rỗng giữ nguyên danh sách thật', () => {
    expect(() =>
      filterByOrg('abc' as unknown as [], 'org1'),
    ).toThrow(TypeError);
    const rows = [{ organizeId: 'ORG1' }, { organizeId: 'org2' }, {}];
    expect(filterByOrg(rows, '')).toEqual(rows);
    expect(filterByOrg(rows, 'org1')).toEqual([rows[0], rows[2]]);
    expect(filterByOrg([], 'org1')).toEqual([]);
  });
});
