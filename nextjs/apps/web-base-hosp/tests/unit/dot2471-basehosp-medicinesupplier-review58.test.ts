import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2471 review vòng 58 slice 2 (MedicineSupplier A396 Index/
 * A397 Form, Views/MedicineSupplier gốc): Index tìm Tên/Mã/Mã
 * đầu chữ, Tạo mới/Sửa (không Xóa), cột Tên/Mã/Mã đầu chữ/Địa
 * chỉ liên hệ/Số điện thoại liên hệ/Hiệu lực/audit/Thứ tự; Form
 * Tổ chức* (OrganizeId select Organize/GetChildTreeSelectJson),
 * Tên* (gysmc, keyup tự sinh py), Mã* (gysCode, focus tạo mới
 * tự sinh HOME/GetNewFieldUniqueValue — nhóm blocked, nhập tay),
 * Địa chỉ* (Dz), Số điện thoại liên hệ* (Lxdh), Mã đầu chữ*
 * (py), Thứ tự (px text), Tùy chọn zt checkbox Hiệu lực mặc
 * định tích, Ghi chú (Bz textarea). Controller gốc chỉ kiểm
 * OrganizeId/cơ sở y tế + ép zt "true"->"1" còn lại "0" lặng lẽ,
 * không kiểm required. HOSP.API MedicineSupplier_SubmitForm
 * (BaseController.Pharmacy.cs) KeyInt(keyValue/id) + Ent overlay
 * entity cũ khi sửa + ApplyFlag zt + RequireMedicalOrg(Org(r))
 * + ForceIdentity (OrganizeId từ envelope phiên; sanitize BFF
 * bỏ OrganizeId client khai nên select Tổ chức gốc thay bằng
 * org phiên — residual), KHÔNG Require trường nào;
 * SysMedicineSupplierRepo chỉ chặn trùng gysCode trong org
 * (null/rỗng không khớp equality nên lọt), tạo mới Insert thẳng
 * (gysmc/gysCode/Dz/Lxdh/py null lọt xt_ypgys), sửa Update toàn
 * entity (explicit rỗng xóa Tên/Mã/Địa chỉ/Điện thoại/py cũ,
 * Bz/Lxr/.../px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng
 * lẽ, keyValue<=0 rơi nhánh tạo mới của repo nhưng ApplyFlag/
 * ForceIdentity coi là sửa). Lưới MedicineSupplier_GetGridJson
 * trả Paged(List<SysMedicineSupplierEntity> select * xt_ypgys,
 * lọc OrganizeId phiên, tìm gysmc/gysCode/py) còn record lỏng
 * dù form 'row' đã typed dot-2369; select Tổ chức
 * Organize_GetChildTreeSelectJson trả Node(Id, Name, Id,
 * ParentId|null) cũng record lỏng. Nhãn Next Mã/Tên nhà cung
 * cấp + Điện thoại + Trạng thái, cột Lxr không có ở gốc, thứ tự
 * gysCode trước gysmc/py trước Dz/Lxdh/px trước zt lệch gốc.
 * callBase mock: không upstream/DB/login thật.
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

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'MedicineSupplier_SubmitForm', ...body }),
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
  expect(action).toBe('MedicineSupplier_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

const VALID = {
  gysmc: 'NCC A',
  gysCode: 'GYS01',
  Dz: 'Hà Nội',
  Lxdh: '0900000000',
  py: 'NCCA',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2471 MedicineSupplier_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã/Địa chỉ/Điện thoại/py -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { ...VALID, gysmc: undefined } },
      { entity: { gysCode: 'GYS01', Dz: 'HN', Lxdh: '09', py: 'A' } },
      { entity: { gysmc: 'A', Dz: 'HN', Lxdh: '09', py: 'A' } },
      { entity: { gysmc: 'A', gysCode: 'G1', Lxdh: '09', py: 'A' } },
      { entity: { gysmc: 'A', gysCode: 'G1', Dz: 'HN', py: 'A' } },
      { entity: { gysmc: 'A', gysCode: 'G1', Dz: 'HN', Lxdh: '09' } },
      { entity: { ...VALID, gysmc: '  ' } },
      { entity: { ...VALID, gysCode: '' } },
      { entity: { ...VALID, Dz: ' ' } },
      { entity: { ...VALID, Lxdh: '' } },
      { entity: { ...VALID, py: '  ' } },
      { entity: { ...VALID, gysmc: 5 } },
      { entity: { ...VALID, gysCode: 5 } },
      { entity: { ...VALID, Dz: ['HN'] } },
      { entity: { ...VALID, Lxdh: 900000000 } },
      { entity: { ...VALID, py: true } },
      { ...VALID },
      { entity: 'GYS01' },
    ]) {
      const res = await post(body as Record<string, unknown>);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/Bz-Lxr-px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: '7', entity: { gysmc: '' } },
      { keyValue: '7', entity: { gysCode: '  ' } },
      { keyValue: '7', entity: { Dz: '' } },
      { keyValue: '7', entity: { Lxdh: ' ' } },
      { keyValue: '7', entity: { py: '' } },
      { keyValue: '7', entity: { gysmc: 5 } },
      { keyValue: '7', entity: { Lxdh: 5 } },
      // required null bị sanitizeBasePayload bỏ thành vắng mặt
      // (overlay giữ cũ) nên không thuộc explicit-rỗng.
      { keyValue: '7', entity: { Bz: ['ghi'] } },
      { keyValue: '7', entity: { Lxr: 5 } },
      { keyValue: '7', entity: { Email: 5 } },
      { keyValue: '7', entity: { px: 1.5 } },
      { keyValue: '7', entity: { px: 'abc' } },
      { keyValue: '7', entity: { px: '1.5' } },
      { keyValue: '7', entity: { px: 2147483648 } },
      { keyValue: '7', entity: { zt: 'yes' } },
      { keyValue: '7', entity: { zt: 2 } },
      { keyValue: '7', entity: { gysId: '8' } },
      { keyValue: '7', entity: { gysId: 8 } },
      { entity: { gysId: '7', ...VALID } },
      { keyValue: '7', id: '8', entity: { gysmc: 'A' } },
      { keyValue: '0', entity: VALID },
      { keyValue: '-1', entity: VALID },
      { keyValue: 'abc', entity: VALID },
      { keyValue: 7.5, entity: VALID },
      { KEYVALUE: true, entity: VALID },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim required/Ghi chú, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        gysmc: ' NCC A ',
        gysCode: ' GYS01 ',
        Dz: ' Hà Nội ',
        Lxdh: ' 0900000000 ',
        py: ' NCCA ',
        Bz: ' ghi chú ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      ...VALID,
      Bz: 'ghi chú',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; Bz rỗng xóa chủ đích, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' 7 ',
      entity: { gysId: '7', Bz: '', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('7');
    expect(payload.entity).toEqual({
      gysId: 7,
      Bz: '',
      px: 0,
      zt: false,
    });
  });

  it('khóa số nguyên + khóa khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyValue: 7, entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyValue).toBe(7);
  });
});

describe('dot2471 lưới/select MedicineSupplier typed fail-closed', () => {
  const row = {
    gysId: 7,
    gysCode: 'GYS01',
    gysmc: 'NCC A',
    OrganizeId: 'org-1',
    Mcsx: null,
    Srm1: null,
    Srm2: null,
    Khyh: null,
    Yhzh: null,
    Dz: 'Hà Nội',
    Yzbm: null,
    Lxr: null,
    Lxdh: '0900000000',
    Email: null,
    Bz: null,
    py: 'NCCA',
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: 3,
  };

  it('MedicineSupplier_GetGridJson entity đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('MedicineSupplier_GetGridJson');
    expect(schema.safeParse({ rows: [row], total: 1, page: 1, records: 1 }).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          gysCode: null,
          gysmc: null,
          OrganizeId: null,
          Dz: null,
          Lxdh: null,
          py: null,
          px: null,
          zt: null,
        },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, gysId: '7' }],
      [{ ...row, gysId: 7.5 }],
      [{ ...row, gysCode: 5 }],
      [{ ...row, gysmc: 5 }],
      [{ ...row, OrganizeId: 5 }],
      [{ ...row, Dz: 5 }],
      [{ ...row, Lxdh: 5 }],
      [{ ...row, py: 5 }],
      [{ ...row, Bz: 5 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['7'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('select Tổ chức Node đúng qua, nút lệch bị chặn', () => {
    const node = {
      id: 'org-1',
      text: 'Bệnh viện',
      value: 'org-1',
      parentId: null,
      isexpand: true,
      complete: true,
      showcheck: true,
      checkstate: 0,
      hasChildren: false,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    };
    const schema = baseRowsSchemaForAction('Organize_GetChildTreeSelectJson');
    expect(schema.safeParse([node]).success).toBe(true);
    expect(
      schema.safeParse([{ ...node, id: null, text: null, value: null }]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...node, id: 5 }],
      [{ ...node, text: 5 }],
      [{ ...node, value: 'org-2' }],
      [{ ...node, parentId: 0 }],
      [{ ...node, checkstate: '0' }],
      [{ ...node, isexpand: 'true' }],
      ['org-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang nha-cung-cap-thuoc nhãn/thứ tự đúng Form/Index gốc, không Lxr', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/nha-cung-cap-thuoc/page.tsx'),
      'utf8',
    );
    expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(page).toContain("{ name: 'gysmc', label: 'Tên', placeholder: 'Vui lòng nhập tên', required: true }");
    expect(page).toContain("{ name: 'gysCode', label: 'Mã', placeholder: 'Vui lòng nhập mã', required: true }");
    expect(page).toContain("{ name: 'Dz', label: 'Địa chỉ', placeholder: 'Vui lòng nhập địa chỉ', required: true }");
    expect(page).toContain(
      "{ name: 'Lxdh', label: 'Số điện thoại liên hệ', placeholder: 'Vui lòng nhập số điện thoại liên hệ', required: true }",
    );
    expect(page).toContain("{ name: 'py', label: 'Mã đầu chữ', placeholder: '', required: true }");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).toContain(
      "{ name: 'Bz', label: 'Ghi chú', placeholder: '', type: 'textarea', hideInTable: true }",
    );
    expect(page).toContain("{ name: 'px', label: 'Thứ tự', placeholder: '', type: 'number', step: '1' }");
    expect(page).not.toContain("name: 'Lxr'");
    expect(page).not.toContain("label: 'Trạng thái'");
    expect(page).not.toContain("label: 'Mã nhà cung cấp'");
    expect(page).not.toContain("label: 'Tên nhà cung cấp'");
    // Thứ tự Form gốc Tên/Mã/Địa chỉ/Điện thoại/py/Thứ tự/Hiệu
    // lực/Ghi chú, audit cột-only cuối như nhóm catalog
    // dot-1666 (px trước audit thay vì cuối cột Index vì một
    // mảng fields dùng chung cột+form).
    const order = [
      'gysmc',
      'gysCode',
      'Dz',
      'Lxdh',
      'py',
      'px',
      'zt',
      'Bz',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ].map((n) => page.indexOf(`{ name: '${n}'`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
