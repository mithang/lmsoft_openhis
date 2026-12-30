import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { CashPayRowsSchema, CashPaySchema, catalogError } from '@/lib/catalog';

/**
 * Vòng 26 S5b — typed guards fail-closed cho họ hình thức trả
 * tiền mặt (catalog.ts CashPaySchema/CashPayRowsSchema), họ chưa
 * siết sau vòng 25 S5 (tính chất bệnh nhân).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - SystemController.cs GetSysForCashPayList: SUCCESS vô điều
 *   kiện với List<SysCashPaymentModelEntity> (rỗng thật []).
 * - SysForCashPayDmnService.GetList lọc zt == "1" nên zt khác
 *   "1" (kể cả null/'0'/số/bool; SQL Server bỏ qua khoảng trắng
 *   cuối khi so sánh nên '1 ' vẫn là thật) là lệch hợp đồng đã
 *   chứng minh, không phải dữ liệu thật.
 * - SysCashPaymentModelEntity (bảng xt_xjzffs): xjzffsbh int32
 *   non-nullable, px int32 nullable, CreateTime DateTime,
 *   LastModifyTime DateTime?, còn lại string. Nullability cột
 *   chuỗi chưa chứng minh nên giữ null thật, chỉ chặn thiếu
 *   field/sai kiểu (tiền lệ vòng 21/23/24/25); Newtonsoft
 *   serialize mọi property kể cả null nên thiếu field là lệch
 *   hợp đồng. Mã danh tính xjzffs chữ Infinity/NaN chặn như
 *   vòng 19/21/23/24/25, tên xjzffsmc Infinity giữ nguyên văn.
 * - xjzffsbh là danh tính dòng: trùng xjzffsbh ở tầng mảng và
 *   mảng thưa có lỗ là payload lệch spec, chốt ở
 *   CashPayRowsSchema (route tra-tien-mat nối schema mảng này).
 *
 * Trước sửa mọi field qua optStr/optNum/looseStr/looseCode:
 * dòng {}/thiếu danh tính/sai kiểu thành null lặng rồi qua
 * thành hình thức trả tiền mặt giả 200. Nay fail-closed:
 * ApiClient ném BAD_SCHEMA -> route catalogError 502 tiếng
 * Việt có dấu.
 */

const cashReal = {
  xjzffsbh: 5,
  xjzffs: '0',
  xjzffsmc: 'Tien mat',
  zhxz: 'a',
  zt: '1',
  creatorCode: '9f2ec079-7d0f-4fe2-90ab-8b09a8302aba',
  createTime: '2016-12-08T17:06:52.013',
  lastModifyTime: null,
  lastModifierCode: null,
  px: 2,
};
const cashReal2 = {
  xjzffsbh: 13,
  xjzffs: '13',
  xjzffsmc: 'Thanh toan',
  zhxz: 'a',
  zt: '1',
  creatorCode: '000000',
  createTime: '2024-03-29T19:00:00',
  lastModifyTime: null,
  lastModifierCode: null,
  px: 2,
};

describe('vòng 26 S5b — CashPaySchema giữ dữ liệu thật', () => {
  it('dòng thật probe dot-55 qua nguyên vẹn', () => {
    expect(CashPaySchema.parse(cashReal)).toEqual(cashReal);
    expect(CashPayRowsSchema.parse([cashReal, cashReal2])).toEqual([cashReal, cashReal2]);
  });

  it('[] thật qua nguyên vẹn ở tầng mảng (không rỗng giả, không lỗi giả)', () => {
    expect(CashPayRowsSchema.parse([])).toEqual([]);
  });

  it('null thật giữ nguyên: mã/tên/zhxz/px/audit nullable', () => {
    const row = {
      ...cashReal,
      xjzffs: null,
      xjzffsmc: null,
      zhxz: null,
      creatorCode: null,
      lastModifyTime: null,
      lastModifierCode: null,
      px: null,
    };
    expect(CashPaySchema.parse(row)).toEqual(row);
  });

  it('xjzffsbh 0 và biên int32 qua; px 0 giữ nguyên; zt "1 " (khoảng trắng cuối SQL) là thật', () => {
    expect(CashPaySchema.parse({ ...cashReal, xjzffsbh: 0 }).xjzffsbh).toBe(0);
    expect(CashPaySchema.parse({ ...cashReal, xjzffsbh: 2147483647 }).xjzffsbh).toBe(2147483647);
    expect(CashPaySchema.parse({ ...cashReal, xjzffsbh: -2147483648 }).xjzffsbh).toBe(-2147483648);
    expect(CashPaySchema.parse({ ...cashReal, px: 0 }).px).toBe(0);
    expect(CashPaySchema.parse({ ...cashReal, zt: '1 ' }).zt).toBe('1 ');
  });

  it('tên Infinity/NaN giữ nguyên văn; field lạ vendor thêm vẫn passthrough', () => {
    expect(CashPaySchema.parse({ ...cashReal, xjzffsmc: 'Infinity' }).xjzffsmc).toBe('Infinity');
    expect(CashPaySchema.parse({ ...cashReal, xjzffsmc: 'NaN' }).xjzffsmc).toBe('NaN');
    const parsed = CashPaySchema.parse({ ...cashReal, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 26 S5b — payload lệch spec fail-closed, không thành dòng giả', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(CashPaySchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(cashReal)) {
      const row: Record<string, unknown> = { ...cashReal };
      delete row[key];
      expect(CashPaySchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('xjzffsbh sai kiểu/lẻ/ngoài int32/Infinity/NaN/null bị chặn, không thành null lặng', () => {
    for (const bad of ['5', 1.5, 2147483648, -2147483649, Infinity, NaN, true, null, {}, []]) {
      expect(CashPaySchema.safeParse({ ...cashReal, xjzffsbh: bad }).success).toBe(false);
    }
  });

  it('px sai kiểu (chuỗi/bool/lẻ/Infinity/object) bị chặn, không ép kiểu lặng', () => {
    for (const bad of ['2', 1.5, Infinity, NaN, true, false, {}, []]) {
      expect(CashPaySchema.safeParse({ ...cashReal, px: bad }).success).toBe(false);
    }
  });

  it('zt lệch lọc gốc zt="1" bị chặn (null/0/số/bool/trắng), không hiện hình thức đã tắt', () => {
    for (const bad of [null, '0', '', ' ', '01', 1, true, {}, []]) {
      expect(CashPaySchema.safeParse({ ...cashReal, zt: bad }).success).toBe(false);
    }
  });

  it('chuỗi sai kiểu (số/bool/object/mảng) bị chặn, không ép thành chuỗi/null lặng', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(CashPaySchema.safeParse({ ...cashReal, xjzffs: bad }).success).toBe(false);
      expect(CashPaySchema.safeParse({ ...cashReal, xjzffsmc: bad }).success).toBe(false);
      expect(CashPaySchema.safeParse({ ...cashReal, zhxz: bad }).success).toBe(false);
      expect(CashPaySchema.safeParse({ ...cashReal, creatorCode: bad }).success).toBe(false);
      expect(CashPaySchema.safeParse({ ...cashReal, lastModifierCode: bad }).success).toBe(false);
    }
  });

  it('createTime null/trắng/sai kiểu bị chặn (DateTime non-nullable gốc)', () => {
    for (const bad of [null, '', '   ', 1, true, {}, []]) {
      expect(CashPaySchema.safeParse({ ...cashReal, createTime: bad }).success).toBe(false);
    }
  });

  it('mã danh tính xjzffs Infinity/NaN (kể cả khoảng trắng bao) bị chặn', () => {
    for (const bad of ['Infinity', '-Infinity', ' NaN ', '+infinity']) {
      expect(CashPaySchema.safeParse({ ...cashReal, xjzffs: bad }).success).toBe(false);
    }
  });

  it('trùng danh tính xjzffsbh ở tầng mảng bị chặn, không thành tổng giả', () => {
    expect(CashPayRowsSchema.safeParse([cashReal, { ...cashReal2, xjzffsbh: cashReal.xjzffsbh }]).success).toBe(false);
    expect(CashPayRowsSchema.safeParse([cashReal, cashReal]).success).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn ở tầng mảng, không bỏ lặng thành danh sách thiếu', () => {
    const sparse: unknown[] = [cashReal];
    sparse.length = 3;
    sparse[2] = cashReal2;
    expect(CashPayRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseTail: unknown[] = [cashReal, cashReal2];
    sparseTail.length = 3;
    expect(CashPayRowsSchema.safeParse(sparseTail).success).toBe(false);
  });

  it('một dòng rác / Data null trong mảng làm cả danh sách fail, không lọc lặng', () => {
    expect(CashPayRowsSchema.safeParse([cashReal, {}]).success).toBe(false);
    expect(CashPayRowsSchema.safeParse([cashReal, null]).success).toBe(false);
    expect(CashPayRowsSchema.safeParse(null).success).toBe(false);
    expect(CashPayRowsSchema.safeParse(undefined).success).toBe(false);
  });

  it('route tra-tien-mat nối CashPayRowsSchema (chốt trùng/thưa ở đường thật)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/tra-tien-mat/route.ts'),
      'utf8',
    );
    expect(route).toContain('CashPayRowsSchema');
    expect(route).toContain('GetSysForCashPayList');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không rỗng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách hình thức trả tiền mặt',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách hình thức trả tiền mặt');
    expect(body.kind).toBe('UPSTREAM');
  });
});
