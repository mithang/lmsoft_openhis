import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2480 review vòng 61 slice 1 (SysAgriInsuranceChargeCategory
 * A443 Index/A444 Form + SysMedicalRecordChargeCategory A462
 * Index/A463 Form, Views gốc thật cả hai họ; Details A445/A464
 * route kế thừa chờ user ký, không đụng): Form gốc Tổ chức* +
 * Tên* (dlmc) + Mã* (dlCode) + Mã đầu chữ* (py) + (Agri) Cờ
 * ngoại trú/nội trú* (mzzybz select 0 Chung/1 Ngoại trú/2 Nội
 * trú) + Thứ tự (px text) + Trạng thái zt checkbox Hiệu lực
 * mặc định tích; Index chỉ Tạo mới/Sửa, tìm Tên/Mã/Mã đầu chữ,
 * cột Tên/Mã/Mã đầu chữ/(Agri px, mzzybz)/Hiệu lực/audit.
 * HOSP.API *_SubmitForm (BaseController.Settlement.cs) KeyInt +
 * Ent overlay entity cũ khi sửa + ApplyFlag zt + RequireMedicalOrg
 * + ForceIdentity (OrganizeId từ envelope phiên — select Tổ chức
 * gốc thay bằng org phiên, residual), KHÔNG Require trường nào;
 * repo chỉ chặn trùng dlCode trong cùng OrganizeId (null/rỗng
 * không khớp equality nên lọt) — gọi thẳng /api/base tạo
 * xt_nbsfdl/xt_basfdl Tên/Mã/Mã đầu chữ null, mzzybz lạ hiển thị
 * Nội trú lặng lẽ (formatter gốc else), sửa explicit rỗng xóa
 * cũ, px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ,
 * keyValue<=0 lệch nhánh tạo/sửa. Lưới GetGridJson (repo GetList
 * select * lọc OrganizeId phiên, tìm dlCode/dlmc/py) + select
 * GetListSelectJson (GetValidList zt="1") còn record lỏng dù
 * form 'row' đã typed. Nhãn Next Tên/Mã phân loại + zt Trạng
 * thái lệch Index/Form gốc (Tên/Mã/Hiệu lực), thiếu placeholder
 * gốc. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction, baseRowsSchemaForAction } from '@/lib/base-api';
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

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [calledAction, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(calledAction).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ ok: true });
});

const AGRI = 'SysAgriInsuranceChargeCategory_SubmitForm';
const MEDREC = 'SysMedicalRecordChargeCategory_SubmitForm';
const agriValid = { dlmc: ' Nhóm A ', dlCode: ' DL01 ', py: ' na ', mzzybz: '1', px: '2', zt: '1' };
const medrecValid = { dlmc: ' Nhóm B ', dlCode: ' BA01 ', py: ' nb ', px: 3, zt: '0' };

describe('dot-2480 SysAgriInsuranceChargeCategory_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ: trim Tên/Mã/py, px ép số nguyên, qua upstream', async () => {
    const res = await post(AGRI, { entity: { ...agriValid } });
    expect(res.status).toBe(200);
    expect(upstream(AGRI).entity).toMatchObject({
      dlmc: 'Nhóm A', dlCode: 'DL01', py: 'na', mzzybz: '1', px: 2, zt: '1',
    });
  });

  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã/Mã đầu chữ/Cờ -> 400, không upstream', async () => {
    for (const entity of [
      { dlCode: 'A', py: 'a', mzzybz: '0' },
      { dlmc: 'A', py: 'a', mzzybz: '0' },
      { dlmc: 'A', dlCode: 'A', mzzybz: '0' },
      { dlmc: 'A', dlCode: 'A', py: 'a' },
      { ...agriValid, dlmc: '   ' },
      { ...agriValid, dlCode: '' },
      { ...agriValid, py: null },
      { ...agriValid, mzzybz: '' },
      { ...agriValid, mzzybz: '3' },
      { ...agriValid, mzzybz: 1 },
      { ...agriValid, dlmc: 12 },
    ]) {
      callBaseMock.mockClear();
      const res = await post(AGRI, { entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('sửa vắng mặt giữ overlay cũ; explicit rỗng/mzzybz lạ -> 400', async () => {
    const ok = await post(AGRI, { keyValue: '7', entity: { dlId: 7, px: 5 } });
    expect(ok.status).toBe(200);
    upstream(AGRI);
    for (const body of [
      { keyValue: 7, entity: { dlmc: ' ' } },
      { keyValue: 7, entity: { mzzybz: '9' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(AGRI, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

describe('dot-2480 SysMedicalRecordChargeCategory_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ qua upstream; thiếu Tên/Mã/Mã đầu chữ -> 400', async () => {
    const res = await post(MEDREC, { entity: { ...medrecValid } });
    expect(res.status).toBe(200);
    expect(upstream(MEDREC).entity).toMatchObject({
      dlmc: 'Nhóm B', dlCode: 'BA01', py: 'nb', px: 3, zt: '0',
    });
    for (const entity of [
      { dlCode: 'A', py: 'a' },
      { dlmc: 'A', py: 'a' },
      { dlmc: 'A', dlCode: 'A' },
      { ...medrecValid, py: '  ' },
    ]) {
      callBaseMock.mockClear();
      const bad = await post(MEDREC, { entity });
      expect(bad.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('sửa vắng mặt giữ overlay; px/zt/khóa/dlId lệch -> 400 (cả hai họ)', async () => {
    const ok = await post(MEDREC, { keyValue: 9, entity: { dlId: '9', zt: true } });
    expect(ok.status).toBe(200);
    upstream(MEDREC);
    for (const [action, body] of [
      [MEDREC, { entity: { ...medrecValid, px: '1.5' } }],
      [MEDREC, { entity: { ...medrecValid, px: 2147483648 } }],
      [AGRI, { entity: { ...agriValid, zt: 'yes' } }],
      [AGRI, { entity: { ...agriValid, zt: 2 } }],
      [MEDREC, { keyValue: 7, id: 8, entity: { px: 1 } }],
      [AGRI, { keyValue: 0, entity: { ...agriValid } }],
      [MEDREC, { keyValue: -3, entity: { ...medrecValid } }],
      [AGRI, { keyValue: 7, entity: { dlId: 8 } }],
      [MEDREC, { entity: { dlId: 7, ...medrecValid } }],
      [AGRI, { entity: 'x' }],
    ] as const) {
      callBaseMock.mockClear();
      const res = await post(action, body as Record<string, unknown>);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

const agriRow = {
  dlId: 7, dlCode: 'DL01', dlmc: 'Nhóm A', OrganizeId: 'org-top', py: 'na',
  mzzybz: '1', CreatorCode: '000000', CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null, LastModifierCode: null, px: 2, zt: '1',
};
const medrecRow = {
  dlId: 9, dlCode: 'BA01', dlmc: 'Nhóm B', OrganizeId: 'org-top', py: 'nb',
  CreatorCode: '000000', CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null, LastModifierCode: null, px: null, zt: '1',
};

describe('dot-2480 typed grid/select hai họ', () => {
  it('lưới + select hợp lệ qua; lệch dlId/px/kiểu -> fail-closed', () => {
    for (const [grid, select, row] of [
      ['SysAgriInsuranceChargeCategory_GetGridJson', 'SysAgriInsuranceChargeCategory_GetListSelectJson', agriRow],
      ['SysMedicalRecordChargeCategory_GetGridJson', 'SysMedicalRecordChargeCategory_GetListSelectJson', medrecRow],
    ] as const) {
      expect(basePagedSchemaForAction(grid).safeParse([row]).success).toBe(true);
      expect(baseRowsSchemaForAction(select).safeParse([row]).success).toBe(true);
      for (const bad of [
        { ...row, dlId: 'x' },
        { ...row, px: '2' },
        { ...row, dlmc: 3 },
      ]) {
        expect(basePagedSchemaForAction(grid).safeParse([bad]).success).toBe(false);
        expect(baseRowsSchemaForAction(select).safeParse([bad]).success).toBe(false);
      }
    }
  });
});

describe('dot-2480 nhãn/placeholder gốc trên trang', () => {
  it('Tên/Mã/Hiệu lực + placeholder gốc, không còn Tên/Mã phân loại/Trạng thái', () => {
    for (const page of ['phan-loai-bao-hiem-nong-nghiep', 'phan-loai-phi-benh-an']) {
      const src = readFileSync(
        join(process.cwd(), 'src/app/thanh-toan', page, 'page.tsx'),
        'utf8',
      );
      expect(src).toContain("label: 'Tên'");
      expect(src).toContain("label: 'Mã'");
      expect(src).toContain("label: 'Hiệu lực'");
      expect(src).toContain("placeholder: 'Vui lòng nhập tên'");
      expect(src).toContain("placeholder: 'Vui lòng nhập mã'");
      expect(src).not.toContain("label: 'Tên phân loại'");
      expect(src).not.toContain("label: 'Mã phân loại'");
      expect(src).not.toContain("label: 'Trạng thái'");
    }
  });
});
