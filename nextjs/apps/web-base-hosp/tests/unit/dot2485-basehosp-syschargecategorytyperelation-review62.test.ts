import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2485 review vòng 62 slice 3 (SysChargeCategoryTypeRelation
 * A446 Index/A447 Form, Views gốc thật; A448 Details route kế
 * thừa chờ user ký, không đụng): Form gốc Tổ chức* + Loại*
 * (Type select từ điển ChargeCateType) + Nhóm thu phí lớn*
 * (dlCode select ChargeCategory/GetTreeSelectJson theo tổ chức)
 * + Thứ tự px + Trạng thái zt checkbox Hiệu lực mặc định tích;
 * Index chỉ Tạo mới/Sửa, tìm "Mã loại/Mã nhóm lớn", cột
 * Loại/Tên loại (formatter 10 mã)/Mã nhóm lớn/Tên nhóm lớn/
 * Hiệu lực/audit/Thứ tự. Controller gốc ép zt "true"->"1" còn
 * lại "0", chỉ kiểm OrganizeId là cơ sở y tế. HOSP.API
 * SysChargeCategoryTypeRelation_SubmitForm Key(keyValue/id) +
 * Ent overlay entity cũ khi sửa + ApplyFlag zt +
 * RequireMedicalOrg + ForceIdentity (OrganizeId từ envelope
 * phiên — select Tổ chức gốc thay bằng org phiên, residual),
 * KHÔNG Require Type/dlCode; repo SubmitForm insert/update
 * thẳng xt_sfdl_lx không chặn trùng — gọi thẳng /api/base tạo
 * quan hệ Loại/Nhóm null (lưới left join dlmc null, formatter
 * Tên loại rỗng), sửa explicit rỗng xóa Type/dlCode cũ, px/zt
 * lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ, keyValue lệch
 * entity.Id ghi đè bản ghi khác. Lưới GetGridJson trả
 * IList<GetSfDlMc> (entity + dlmc join) còn record lỏng dù form
 * 'row' đã typed. Nhãn Next dlmc "Tên phân loại" + zt "Trạng
 * thái" lệch Index gốc (Tên nhóm lớn/Hiệu lực). callBase mock:
 * không upstream/DB/login thật.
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

const ACTION = 'SysChargeCategoryTypeRelation_SubmitForm';
const valid = { Type: ' WM ', dlCode: ' DL01 ', px: '2', zt: '1' };

describe('dot-2485 SysChargeCategoryTypeRelation_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ: trim Loại/Mã nhóm, px ép số nguyên, qua upstream', async () => {
    const res = await post(ACTION, { entity: { ...valid } });
    expect(res.status).toBe(200);
    expect(upstream(ACTION).entity).toMatchObject({
      Type: 'WM',
      dlCode: 'DL01',
      px: 2,
      zt: '1',
    });
  });

  it('tạo mới thiếu/rỗng/lệch dạng Loại/Nhóm thu phí lớn -> 400, không upstream', async () => {
    for (const entity of [
      { dlCode: 'DL01' },
      { Type: 'WM' },
      { ...valid, Type: '   ' },
      { ...valid, dlCode: '' },
      { ...valid, Type: null },
      { ...valid, Type: 12 },
      { ...valid, dlCode: true },
    ]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, { entity });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('sửa vắng mặt giữ overlay cũ; explicit rỗng -> 400', async () => {
    const ok = await post(ACTION, {
      keyValue: 'rel-1',
      entity: { Id: 'rel-1', px: 5 },
    });
    expect(ok.status).toBe(200);
    upstream(ACTION);
    for (const body of [
      { keyValue: 'rel-1', entity: { Type: ' ' } },
      { keyValue: 'rel-1', entity: { dlCode: '' } },
    ]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('px/zt/khóa/Id lệch -> 400', async () => {
    for (const body of [
      { entity: { ...valid, px: '1.5' } },
      { entity: { ...valid, px: 2147483648 } },
      { entity: { ...valid, zt: 'yes' } },
      { entity: { ...valid, zt: 2 } },
      { keyValue: 'rel-1', id: 'rel-2', entity: { px: 1 } },
      { keyValue: 7, entity: { px: 1 } },
      { keyValue: 'rel-1', entity: { Id: 'rel-2' } },
      { entity: { Id: 'rel-1', ...valid } },
      { entity: 'x' },
    ]) {
      callBaseMock.mockClear();
      const res = await post(ACTION, body as Record<string, unknown>);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

const gridRow = {
  Id: 'rel-1',
  OrganizeId: 'org-top',
  Type: 'WM',
  dlCode: 'DL01',
  dlmc: 'Thuốc Tây',
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  px: 2,
  zt: '1',
};

describe('dot-2485 typed lưới quan hệ loại phí', () => {
  it('lưới hợp lệ qua; lệch Id/px/dlmc kiểu -> fail-closed', () => {
    const grid = 'SysChargeCategoryTypeRelation_GetGridJson';
    expect(basePagedSchemaForAction(grid).safeParse([gridRow]).success).toBe(true);
    for (const bad of [
      { ...gridRow, Id: '' },
      { ...gridRow, px: '2' },
      { ...gridRow, dlmc: 3 },
      { ...gridRow, Type: 3 },
    ]) {
      expect(basePagedSchemaForAction(grid).safeParse([bad]).success).toBe(false);
    }
  });
});

describe('dot-2485 nhãn gốc trên trang', () => {
  it('Tên nhóm lớn/Hiệu lực, không còn Tên phân loại/Trạng thái', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/thanh-toan/quan-he-phan-loai-phi/page.tsx'),
      'utf8',
    );
    expect(src).toContain("label: 'Tên nhóm lớn'");
    expect(src).toContain("label: 'Hiệu lực'");
    expect(src).not.toContain("label: 'Tên phân loại'");
    expect(src).not.toContain("label: 'Trạng thái'");
  });
});
