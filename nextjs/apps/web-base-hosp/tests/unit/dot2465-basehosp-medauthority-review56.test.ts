import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2465 review vòng 56 slice 2 (SysMedicineAuthorityRelation
 * A283 Form/A285 GetFormJson/A288 Index/A289 SubmitForm + họ
 * SysMedicineAuthority A281 Index): Index gốc 2 lưới — trái nhân
 * viên GetGridJson (cột gh Mã nhân viên/Name Họ tên/
 * DepartmentName Khoa, tìm Mã nhân viên/Họ tên/Khoa phòng),
 * phải GetGridQx (name Họ tên/qxCode Mã quyền/qxmc Quyền, tìm
 * Mã quyền/Tên quyền), nút Gán quyền mở Form cây checkbox
 * GetAuthorityList (nhóm 1 Thuốc đặc biệt/2 Nhóm thu phí lớn/
 * 3 Kháng sinh, lá qxId/qxmc/qxCode, checkstate = đang gán),
 * lưu UpdateAuthority {gh, AuthorityList csv getCheckedNodes}.
 * Form gốc KHÔNG gọi GetFormJson/SubmitForm quan hệ — SubmitForm
 * ghi entity thô xt_qxkz_rel không kiểm gh/qxId/trùng nên BFF
 * giữ chặn 403 (dot-2411), GetFormJson 'row' đã typed dot-2369.
 * Họ A281: SysMedicineAuthority Index cột qxCode Mã/qxmc Tên/
 * rel_lxname Loại/rel_name Nội dung quyền/zt Hiệu lực + audit,
 * Form Tổ chức/Mã quyền/Tên quyền/Loại (bắt buộc) 1/2/3 + select điều
 * kiện Thuốc đặc biệt (ypsx 9/4/5/6)/Nhóm thu phí lớn (sfdl)/
 * Kháng sinh (kss 0/1/2) required, submit suy rel_value +
 * rel_lxywcode/rel_lxywdesc theo loại, zt checkbox Hiệu lực.
 * HOSP.API BaseController.Settlement.cs: Authority_GetGridJson
 * List<SysMedicineAuthorityVO> mảng trần (GetList zt=1 org
 * phiên + rel_lxname/rel_name suy), Authority_SubmitForm Ent
 * overlay + ApplyFlag + ForceIdentity KHÔNG Require (repo chỉ
 * chặn trùng qxCode/qxmc/loại+giá trị, null/rỗng lọt equality),
 * Relation_GetGridJson Paged(List<SysStaffVO> staff.* +
 * DepartmentName/OrganizeName), GetGridQx List<RelationVO>
 * phẳng (qxCode/qxmc/name/departmentCode/departmentName + b.*),
 * GetAuthorityList List<Node>, UpdateAuthority Require gh +
 * PListOrClear (vắng AuthorityList = giữ nguyên success giả,
 * explicit rỗng = xóa hết). Lưới/cây còn record lỏng, chưa
 * validator BFF cho Authority_SubmitForm/UpdateAuthority, nhãn
 * Next lệch gốc (Nhân viên/Mã bác sĩ/Trạng thái, Mã/Tên ủy
 * quyền). callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  basePagedSchemaForAction,
  baseRowSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { BASE_WRITE_ACTIONS } from '@/lib/base-actions';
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
  const [called, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-12-24 10:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
};

const authorityRow = {
  qxId: 'qx-1',
  qxCode: 'QX01',
  qxmc: 'Quyền gây mê',
  rel_lxcode: '1',
  rel_value: '9',
  rel_qxId: null,
  OrganizeId: 'org-top',
  ...audit,
  memo: null,
  rel_lxywcode: 'tsypbz',
  rel_lxywdesc: 'Thuốc đặc biệt',
  rel_lxname: 'Thuốc đặc biệt',
  rel_name: 'Thuốc gây mê',
};

const staffRow = {
  Id: 'staff-1',
  OrganizeId: 'org-top',
  TopOrganizeId: 'org-top',
  gh: 'BS01',
  zjlx: null,
  zjh: null,
  Name: 'Nguyễn Văn A',
  py: 'NVA',
  DepartmentCode: 'K01',
  zc: null,
  HeadIcon: null,
  Gender: true,
  Birthday: null,
  MobilePhone: null,
  Email: null,
  WeChat: null,
  ManagerCode: null,
  px: null,
  Description: null,
  ...audit,
  kflb: null,
  mbqx: null,
  gjybdm: null,
  MsEmail: null,
  yszydm: null,
  DepartmentName: 'Khoa Dược',
  OrganizeName: 'Bệnh viện',
  staffName: null,
  staffNames: null,
};

const qxRow = {
  qxCode: 'QX01',
  qxmc: 'Quyền gây mê',
  name: 'Nguyễn Văn A',
  departmentCode: 'K01',
  departmentName: 'Khoa Dược',
  id: 'rel-1',
  qxId: 'qx-1',
  gh: 'BS01',
  ysxm: null,
  OrganizeId: 'org-top',
  ...audit,
  memo: null,
};

const nodeRow = {
  id: '1',
  text: 'Thuốc đặc biệt',
  value: 'tsypbz',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: true,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

const validCreate = {
  qxCode: ' QX02 ',
  qxmc: ' Quyền kháng sinh ',
  rel_lxcode: '3',
  rel_value: '1',
  rel_lxywcode: 'kssCode',
  rel_lxywdesc: 'Kháng sinh',
  zt: '1',
};

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot-2465 typed lưới/cây họ ủy quyền thuốc', () => {
  it('A281 Authority_GetGridJson VO typed, mảng trần + paged', () => {
    const schema = basePagedSchemaForAction('SysMedicineAuthority_GetGridJson');
    expect(schema.safeParse([authorityRow]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...authorityRow, qxId: null }],
      [{ ...authorityRow, qxId: '  ' }],
      [{ ...authorityRow, rel_name: 1 }],
      [{ ...authorityRow, zt: 1 }],
      [{ qxId: 'qx-1', qxCode: 'QX01' }],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('A288 Relation_GetGridJson SysStaffVO typed paged', () => {
    const schema = basePagedSchemaForAction(
      'SysMedicineAuthorityRelation_GetGridJson',
    );
    expect(
      schema.safeParse({ rows: [staffRow], total: 1, page: 1, records: 1 })
        .success,
    ).toBe(true);
    expect(
      schema.safeParse({ rows: [], total: 0, page: 1, records: 0 }).success,
    ).toBe(true);
    for (const bad of [
      { rows: [{}], total: 1, page: 1, records: 1 },
      { rows: [{ ...staffRow, Id: 5 }], total: 1, page: 1, records: 1 },
      { rows: [{ ...staffRow, gh: 5 }], total: 1, page: 1, records: 1 },
      {
        rows: [{ ...staffRow, DepartmentName: 5 }],
        total: 1,
        page: 1,
        records: 1,
      },
      { rows: [{ Id: 'staff-1', gh: 'BS01' }], total: 1, page: 1, records: 1 },
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('GetGridQx RelationVO + A283 GetAuthorityList Node typed rows', () => {
    const qx = baseRowsSchemaForAction('SysMedicineAuthorityRelation_GetGridQx');
    expect(qx.safeParse([qxRow]).success).toBe(true);
    expect(qx.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...qxRow, id: null }],
      [{ ...qxRow, qxCode: 1 }],
      [{ ...qxRow, CreateTime: null }],
      [{ name: 'A', qxCode: 'QX01', qxmc: 'Quyền' }],
    ]) {
      expect(qx.safeParse(bad).success).toBe(false);
    }
    const tree = baseRowsSchemaForAction(
      'SysMedicineAuthorityRelation_GetAuthorityList',
    );
    expect(
      tree.safeParse([
        nodeRow,
        { ...nodeRow, id: 'qx-1', text: 'Quyền gây mê', value: 'QX01', parentId: '1', checkstate: 1, hasChildren: false },
      ]).success,
    ).toBe(true);
    for (const bad of [
      [{}],
      [{ ...nodeRow, id: null }],
      [{ ...nodeRow, checkstate: '0' }],
      [{ ...nodeRow, checkstate: -1 }],
      [{ ...nodeRow, hasChildren: 'true' }],
    ]) {
      expect(tree.safeParse(bad).success).toBe(false);
    }
  });

  it('A285 GetFormJson typed giữ nguyên, A289 SubmitForm vẫn chặn BFF', async () => {
    const schema = baseRowSchemaForAction(
      'SysMedicineAuthorityRelation_GetFormJson',
    );
    expect(schema.safeParse({}).success).toBe(false);
    expect(BASE_WRITE_ACTIONS['SysMedicineAuthorityRelation_SubmitForm']).toBeUndefined();
    const res = await post('SysMedicineAuthorityRelation_SubmitForm', {
      entity: { gh: 'BS01', qxId: 'qx-1' },
    });
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2465 SysMedicineAuthority_SubmitForm validator BFF', () => {
  it('tạo mới hợp lệ 3 loại: trim mã/tên, qua upstream', async () => {
    const res = await post('SysMedicineAuthority_SubmitForm', {
      entity: validCreate,
    });
    expect(res.status).toBe(200);
    const payload = upstream('SysMedicineAuthority_SubmitForm');
    expect(payload.entity).toMatchObject({
      qxCode: 'QX02',
      qxmc: 'Quyền kháng sinh',
      rel_lxcode: '3',
      rel_value: '1',
      rel_lxywcode: 'kssCode',
    });
    callBaseMock.mockClear();
    const res2 = await post('SysMedicineAuthority_SubmitForm', {
      entity: {
        qxCode: 'QX03',
        qxmc: 'Quyền nhóm phí',
        rel_lxcode: '2',
        rel_value: '01',
        rel_lxywcode: 'sfdlCode',
        rel_lxywdesc: 'Nhóm thu phí lớn',
      },
    });
    expect(res2.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('tạo mới thiếu/rỗng mã, tên, loại, giá trị điều kiện -> 400', async () => {
    for (const entity of [
      { ...validCreate, qxCode: '  ' },
      { ...validCreate, qxmc: '' },
      { qxCode: 'QX02', qxmc: 'A' },
      { ...validCreate, rel_value: '' },
      { ...validCreate, rel_lxywcode: undefined },
    ]) {
      const clean = Object.fromEntries(
        Object.entries(entity).filter(([, v]) => v !== undefined),
      );
      const res = await post('SysMedicineAuthority_SubmitForm', { entity: clean });
      expect(res.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('loại/giá trị enum/derived lệch gốc -> 400', async () => {
    for (const entity of [
      { ...validCreate, rel_lxcode: '4' },
      { ...validCreate, rel_value: '3' },
      {
        ...validCreate,
        rel_lxcode: '1',
        rel_value: '7',
        rel_lxywcode: 'tsypbz',
        rel_lxywdesc: 'Thuốc đặc biệt',
      },
      { ...validCreate, rel_lxywcode: 'tsypbz' },
      { ...validCreate, rel_lxywdesc: 'Thuốc đặc biệt' },
      { ...validCreate, qxCode: 5 },
      { ...validCreate, zt: 'yes' },
      { ...validCreate, memo: 5 },
    ]) {
      const res = await post('SysMedicineAuthority_SubmitForm', { entity });
      expect(res.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa: vắng mặt giữ overlay, explicit rỗng/khóa lệch/qxId tạo mới -> 400', async () => {
    const ok = await post('SysMedicineAuthority_SubmitForm', {
      keyValue: 'qx-1',
      entity: { qxId: 'qx-1', qxmc: 'Tên mới', zt: '0' },
    });
    expect(ok.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    callBaseMock.mockClear();
    for (const body of [
      { keyValue: 'qx-1', entity: { qxCode: '' } },
      { keyValue: 'qx-1', entity: { qxId: 'qx-2' } },
      { keyValue: '  ', entity: validCreate },
      { entity: { ...validCreate, qxId: 'qx-9' } },
      // Đổi loại mà không gửi giá trị/derived mới -> giữ derived cũ lệch.
      { keyValue: 'qx-1', entity: { rel_lxcode: '2' } },
      { keyValue: 'qx-1', entity: { rel_value: '01' } },
    ]) {
      const res = await post('SysMedicineAuthority_SubmitForm', body);
      expect(res.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2465 SysMedicineAuthorityRelation_UpdateAuthority validator BFF', () => {
  it('hợp lệ: gh + csv gồm id nhóm, explicit rỗng xóa hết qua upstream', async () => {
    const res = await post('SysMedicineAuthorityRelation_UpdateAuthority', {
      gh: ' BS01 ',
      AuthorityList: '1,qx-1,qx-2',
    });
    expect(res.status).toBe(200);
    const payload = upstream('SysMedicineAuthorityRelation_UpdateAuthority');
    expect(payload.gh).toBe('BS01');
    expect(payload.AuthorityList).toBe('1,qx-1,qx-2');
    callBaseMock.mockClear();
    const clear = await post('SysMedicineAuthorityRelation_UpdateAuthority', {
      gh: 'BS01',
      AuthorityList: '',
    });
    expect(clear.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('gh thiếu/rỗng/lệch dạng, AuthorityList vắng/lệch dạng -> 400', async () => {
    for (const body of [
      { AuthorityList: 'qx-1' },
      { gh: '  ', AuthorityList: 'qx-1' },
      { gh: 5, AuthorityList: 'qx-1' },
      { gh: 'BS01' },
      { gh: 'BS01', AuthorityList: 5 },
      { gh: 'BS01', AuthorityList: ['qx-1'] },
      { gh: 'BS01', AuthorityList: { id: 'qx-1' } },
    ]) {
      const res = await post(
        'SysMedicineAuthorityRelation_UpdateAuthority',
        body as Record<string, unknown>,
      );
      expect(res.status).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2465 nhãn gốc 2 trang ủy quyền thuốc', () => {
  it('quan-he: Họ tên/Mã nhân viên/Hiệu lực; uy-quyen: Mã quyền/Tên quyền bắt buộc/Loại/Nội dung quyền/Hiệu lực', () => {
    const root = join(process.cwd(), 'src/app/thanh-toan');
    const relation = readFileSync(
      join(root, 'quan-he-uy-quyen-thuoc/page.tsx'),
      'utf8',
    );
    expect(relation).toContain("{ name: 'Name', label: 'Họ tên' }");
    expect(relation).toContain("{ name: 'gh', label: 'Mã nhân viên' }");
    expect(relation).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(relation).not.toContain('Mã bác sĩ');
    const authority = readFileSync(join(root, 'uy-quyen-thuoc/page.tsx'), 'utf8');
    expect(authority).toContain("{ name: 'qxCode', label: 'Mã quyền', placeholder: 'Vui lòng nhập mã' , required: true}");
    expect(authority).toContain("{ name: 'qxmc', label: 'Tên quyền', placeholder: '', required: true }");
    expect(authority).toContain("{ name: 'rel_lxname', label: 'Loại', hideInForm: true }");
    expect(authority).toContain("{ name: 'rel_name', label: 'Nội dung quyền', hideInForm: true }");
    expect(authority).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });
});
