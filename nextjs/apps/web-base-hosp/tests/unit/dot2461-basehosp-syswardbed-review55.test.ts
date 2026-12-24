import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2461 review vòng 55 slice 1/3 (SysWardBed A328 Form/A332
 * Index; họ Pharmacy* còn PARTIAL chỉ còn OpenMedicine đã có
 * validator dot-2460 + 6 route chết kế thừa A408-A413 nên chuyển
 * fallback WardBed theo phân công): Form gốc
 * Views/SysWardBed/Form.cshtml bắt buộc Tổ chức* (OrganizeId
 * select cây), Mã khu bệnh* (bqCode select GetWardBindSelect
 * theo tổ chức), Phòng bệnh* (bfCode select
 * SysWardRoom/GetWardRoomValidSelect theo khu), Mã* (cwCode,
 * focus tạo mới tự sinh qua HOME/GetNewFieldUniqueValue — nhóm
 * blocked, nhập tay như hiện tại), Tên* (cwmc), Loại giường
 * bệnh* (cwlx EnumWardBedType 1 Nam/2 Nữ/3 Hỗn hợp), Cấp giường
 * bệnh* (cwdj dict BedGrade), Hiệu lực zt checkbox mặc định
 * tích; khối jcbz + 4 phí cwf/djyyjsf/bszlf/yymjkqjhf nằm trong
 * comment Razor @*...*@ của form gốc (không render, không bắt
 * buộc gốc — UI Next dot-2420 đang hiện + required, residual
 * riêng, validator chỉ kiểm dạng khi có mặt). Index gốc tìm
 * Mã/Tên, Tạo mới/Sửa (không Xóa — Next có Xóa qua
 * SysWardBed_DeleteForm API, residual), cột Mã/Tên/Khu bệnh
 * (bqmc)/Phòng bệnh (bfNo)/Loại giường bệnh/Hiệu lực/audit.
 * Controller gốc chỉ ép jcbz/zt "true"->"1" còn lại "0" lặng lẽ,
 * không kiểm required. HOSP.API SysWardBed_SubmitForm
 * (BaseController.Settlement.cs) KeyInt(cwId,keyValue) + Ent
 * overlay entity cũ khi sửa + ApplyFlag jcbz (mặc định "0")/zt
 * + ForceIdentity (OrganizeId từ envelope phiên; sanitize BFF
 * bỏ OrganizeId client khai nên select Tổ chức gốc thay bằng
 * org phiên — residual), KHÔNG Require trường nào;
 * SysWardBedRepo chỉ chặn trùng cwCode trong cùng OrganizeId
 * (null/rỗng không khớp equality nên lọt), tạo mới Insert
 * thẳng (bqCode/bfCode/cwCode/cwmc/cwlx/cwdj null lọt xt_cw,
 * giường mất khu/phòng/mã/tên/loại/cấp tra cứu), sửa Update
 * toàn entity (explicit rỗng xóa khu/phòng/mã/tên/loại/cấp cũ,
 * cwlx ngoài 1/2/3, phí/jcbz/px/zt/sfzy lệch dạng lọt
 * Ent/ApplyFlag thành "0"/null lặng lẽ, cwId<=0 rơi nhánh tạo
 * mới của repo nhưng ApplyFlag/ForceIdentity coi là sửa).
 * Lưới SysWardBed_GetGridJson trả Paged(List<SysWardBedVO :
 * SysWardBedEntity> + bqmc/bfNo, lọc OrganizeId phiên + tổ
 * chức y tế, tìm cwCode/cwmc) còn record lỏng dù form 'row' đã
 * typed dot-2366. UI Next required đủ 6 trường + 4 phí nhưng
 * gọi thẳng /api/base bỏ qua UI được. callBase mock: không
 * upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction } from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'SysWardBed_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe('SysWardBed_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

const VALID = {
  bqCode: 'BQ01',
  bfCode: 'BF01',
  cwCode: 'CW01',
  cwmc: 'Giường 01',
  cwlx: '1',
  cwdj: '1',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2461 SysWardBed_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng khu/phòng/mã/tên/loại/cấp -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { ...VALID, bqCode: undefined } },
      { entity: { bfCode: 'BF01', cwCode: 'CW01', cwmc: 'G1', cwlx: '1', cwdj: '1' } },
      { entity: { bqCode: 'BQ01', cwCode: 'CW01', cwmc: 'G1', cwlx: '1', cwdj: '1' } },
      { entity: { bqCode: 'BQ01', bfCode: 'BF01', cwmc: 'G1', cwlx: '1', cwdj: '1' } },
      { entity: { bqCode: 'BQ01', bfCode: 'BF01', cwCode: 'CW01', cwlx: '1', cwdj: '1' } },
      { entity: { bqCode: 'BQ01', bfCode: 'BF01', cwCode: 'CW01', cwmc: 'G1', cwdj: '1' } },
      { entity: { bqCode: 'BQ01', bfCode: 'BF01', cwCode: 'CW01', cwmc: 'G1', cwlx: '1' } },
      { entity: { ...VALID, bqCode: '  ' } },
      { entity: { ...VALID, bfCode: '' } },
      { entity: { ...VALID, cwCode: ' ' } },
      { entity: { ...VALID, cwmc: '' } },
      { entity: { ...VALID, cwdj: '  ' } },
      { entity: { ...VALID, cwlx: '' } },
      { entity: { ...VALID, cwlx: '0' } },
      { entity: { ...VALID, cwlx: '4' } },
      { entity: { ...VALID, cwlx: 'nam' } },
      { entity: { ...VALID, cwlx: 1 } },
      { entity: { ...VALID, bqCode: 5 } },
      { entity: { ...VALID, cwCode: ['CW01'] } },
      { entity: { ...VALID, cwmc: 5 } },
      { ...VALID },
      { entity: 'CW01' },
    ]) {
      const res = await post(body as Record<string, unknown>);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/cwlx-phí-jcbz-px-zt-sfzy lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: '7', entity: { bqCode: '' } },
      { keyValue: '7', entity: { bfCode: '  ' } },
      { keyValue: '7', entity: { cwCode: '' } },
      { keyValue: '7', entity: { cwmc: ' ' } },
      { keyValue: '7', entity: { cwdj: '' } },
      { keyValue: '7', entity: { cwlx: '9' } },
      { keyValue: '7', entity: { cwlx: 2 } },
      { keyValue: '7', entity: { bqCode: 5 } },
      // null bị sanitizeBasePayload bỏ thành vắng mặt (overlay
      // giữ cũ) nên không thuộc explicit-rỗng.
      { keyValue: '7', entity: { cwf: 'abc' } },
      { keyValue: '7', entity: { djyyjsf: '1.2.3' } },
      { keyValue: '7', entity: { bszlf: ['1'] } },
      { keyValue: '7', entity: { yymjkqjhf: true } },
      { keyValue: '7', entity: { jcbz: 'yes' } },
      { keyValue: '7', entity: { jcbz: 2 } },
      { keyValue: '7', entity: { px: 1.5 } },
      { keyValue: '7', entity: { px: 'abc' } },
      { keyValue: '7', entity: { px: 2147483648 } },
      { keyValue: '7', entity: { zt: 'yes' } },
      { keyValue: '7', entity: { zt: 2 } },
      { keyValue: '7', entity: { sfzy: 'yes' } },
      { keyValue: '7', entity: { sfzy: 2 } },
      { keyValue: '7', entity: { cwId: '8' } },
      { keyValue: '7', entity: { cwId: 8 } },
      { entity: { ...VALID, cwId: '7' } },
      { cwId: '7', keyValue: '8', entity: { cwmc: 'G1' } },
      { keyValue: '0', entity: VALID },
      { keyValue: '-1', entity: VALID },
      { cwId: 'abc', entity: VALID },
      { keyValue: 7.5, entity: VALID },
      { KEYVALUE: true, entity: VALID },
    ]) {
      const res = await post(body as Record<string, unknown>);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim khu/phòng/mã/tên/cấp, phí chuỗi/số giữ dạng chuỗi entity', async () => {
    const res = await post({
      entity: {
        bqCode: ' BQ01 ',
        bfCode: ' BF01 ',
        cwCode: ' CW01 ',
        cwmc: ' Giường 01 ',
        cwlx: ' 2 ',
        cwdj: ' 1 ',
        jcbz: '1',
        cwf: ' 100.5 ',
        djyyjsf: 0,
        bszlf: '0',
        yymjkqjhf: '12',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      bqCode: 'BQ01',
      bfCode: 'BF01',
      cwCode: 'CW01',
      cwmc: 'Giường 01',
      cwlx: '2',
      cwdj: '1',
      jcbz: '1',
      cwf: '100.5',
      djyyjsf: '0',
      bszlf: '0',
      yymjkqjhf: '12',
      zt: '1',
    });
  });

  it('tạo mới không phí/jcbz (comment gốc) vẫn qua; phí rỗng = vắng mặt', async () => {
    const res = await post({ entity: { ...VALID, cwf: '', zt: '1' } });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({ ...VALID, zt: '1' });
  });

  it('sửa vắng mặt giữ overlay; px 0/zt false/jcbz 0/sfzy false giữ', async () => {
    const res = await post({
      keyValue: ' 7 ',
      entity: { cwId: '7', px: 0, zt: false, jcbz: '0', sfzy: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('7');
    expect(payload.entity).toEqual({
      cwId: 7,
      px: 0,
      zt: false,
      jcbz: '0',
      sfzy: false,
    });
  });

  it('khóa cwId số nguyên + khóa khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ CwId: 7, entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().CwId).toBe(7);
  });
});

describe('dot2461 lưới SysWardBed typed fail-closed', () => {
  const row = {
    cwId: 7,
    OrganizeId: 'org-1',
    cwCode: 'CW01',
    cwmc: 'Giường 01',
    bqCode: 'BQ01',
    jcbz: '0',
    cwf: null,
    djyyjsf: null,
    bszlf: null,
    yymjkqjhf: null,
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: null,
    bfCode: 'BF01',
    cwlx: '1',
    sfzy: false,
    cwdj: '1',
    bqmc: 'Khu A',
    bfNo: '101',
  };

  it('SysWardBed_GetGridJson VO đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('SysWardBed_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          cwCode: null,
          cwmc: null,
          bqCode: null,
          jcbz: null,
          CreatorCode: null,
          zt: null,
          bfCode: null,
          cwlx: null,
          sfzy: null,
          cwdj: null,
          bqmc: null,
          bfNo: null,
        },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, cwId: '7' }],
      [{ ...row, cwId: 7.5 }],
      [{ ...row, OrganizeId: null }],
      [{ ...row, OrganizeId: 5 }],
      [{ ...row, cwCode: 5 }],
      [{ ...row, cwmc: 5 }],
      [{ ...row, bqCode: 5 }],
      [{ ...row, bfCode: 5 }],
      [{ ...row, cwlx: 1 }],
      [{ ...row, cwdj: 1 }],
      [{ ...row, bqmc: 5 }],
      [{ ...row, bfNo: 101 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, sfzy: 'false' }],
      [{ ...row, CreateTime: null }],
      ['7'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});
