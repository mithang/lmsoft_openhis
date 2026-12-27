import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2441 review vòng 40 (Module/ModuleButton, A101–A105 + A111–A113
 * PASS tĩnh + A399–A404 Index/Form/Details kế thừa có view thật):
 * Views/Module/Form.cshtml gốc bắt buộc Tên* + Mục tiêu* Target
 * (expand/iframe/open/blank), Views/ModuleButton/Form.cshtml bắt
 * buộc Tên* + Mã* và luôn gửi ModuleId=moduleId query. HOSP.API
 * Module_SubmitForm/ModuleButton_SubmitForm (BaseController.Sys.cs)
 * Ent overlay khi sửa, ApplyFlag zt — KHÔNG Require trường nào:
 * gọi thẳng /api/base tạo menu không tên/Target lạ, nút không
 * tên/mã/ModuleId (mồ côi + tự cấp Sys_OrganizeAuthorize), sửa
 * explicit rỗng xóa Name/Code cũ, zt lạ thành "0" lặng lẽ.
 * Defect UI thật: submitButton (nut-chuc-nang/module-button.ts,
 * dot-2400) gửi field PHẲNG top-level trong khi Ent<T> chỉ đọc
 * req.entity (thiếu entity -> Fail "Dữ liệu gửi lên không được để
 * trống") — lưu nút từ UI Next luôn lỗi upstream, chưa từng chứng
 * minh ghi live (action root-only). Fix: submitButton bọc entity,
 * BFF ép required/Target/px/zt phía server (tiền lệ
 * dot-2427..2440) + typed lưới ModuleButton_GetGridJson
 * (SysModuleButtonVO = entity + IsOpenToOrg) tái dùng spec form
 * 'row' dot-2371. callBase mock: không chạm upstream/DB thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { submitButton } from '@/app/to-chuc/nut-chuc-nang/module-button';
import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  basePagedSchemaForAction,
} from '@/lib/base-api';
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

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstreamPayload(action: string): Record<string, unknown> {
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
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2441 submitButton gửi entity đúng contract Ent', () => {
  it('field nút nằm trong entity, keyValue top-level khi sửa', async () => {
    const bodies: Record<string, unknown>[] = [];
    const fetchFn = async (_url: string, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(
        JSON.stringify({ ok: true, data: { result: { message: 'Thao tác thành công.' } } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    };
    const values = {
      name: 'Thêm',
      code: 'add',
      urlAddress: '/a',
      px: '2',
      zt: false,
      description: '',
    };
    await submitButton(fetchFn, 'mod-2', null, values);
    expect(bodies[0]).toEqual({
      action: 'ModuleButton_SubmitForm',
      entity: {
        ModuleId: 'mod-2',
        Name: 'Thêm',
        Code: 'add',
        UrlAddress: '/a',
        px: 2,
        zt: 'false',
        Description: '',
      },
    });
    await submitButton(fetchFn, 'mod-2', 'btn-1', values);
    expect(bodies[1]).toMatchObject({
      keyValue: 'btn-1',
      entity: { ModuleId: 'mod-2' },
    });
  });
});

describe('dot2441 Module_SubmitForm BFF ép required gốc', () => {
  const VALID = { Name: 'Danh mục', Target: 'expand', zt: 'true' };

  it('tạo mới thiếu/rỗng/lệch dạng Name/Target -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { Target: 'expand' } },
      { entity: { Name: 'Danh mục' } },
      { entity: { ...VALID, Name: '   ' } },
      { entity: { ...VALID, Name: 123 } },
      { entity: { ...VALID, Target: '' } },
      { entity: { ...VALID, Target: 'popup' } },
      { entity: { ...VALID, Target: 1 } },
      // Field phẳng ngoài entity: Ent chỉ đọc req.entity.
      { ...VALID },
      { entity: 'Danh mục' },
      { entity: { Id: 'mod-1', Target: 'expand' } },
    ]) {
      const res = await post('Module_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/lệch dạng -> 400; khóa lệch dạng -> 400', async () => {
    for (const body of [
      { keyValue: 'mod-1', entity: { Name: '' } },
      { keyValue: 'mod-1', entity: { Target: '  ' } },
      { keyValue: 'mod-1', entity: { Target: 'window' } },
      { keyValue: 'mod-1', entity: { px: '1.5' } },
      { keyValue: 'mod-1', entity: { px: 2147483648 } },
      { keyValue: 'mod-1', entity: { zt: 'yes' } },
      { keyValue: 'mod-1', entity: { UrlAddress: 5 } },
      { keyValue: 5, entity: { ...VALID } },
      { id: ['mod-1'], entity: { ...VALID } },
    ]) {
      const res = await post('Module_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ tạo/sửa qua, trim + px chuẩn hóa; sửa vắng mặt giữ overlay', async () => {
    const res = await post('Module_SubmitForm', {
      entity: { Name: '  Danh mục ', Target: 'iframe', px: '3', zt: 'true' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload('Module_SubmitForm')).toEqual({
      entity: { Name: 'Danh mục', Target: 'iframe', px: 3, zt: 'true' },
    });

    callBaseMock.mockClear();
    const res2 = await post('Module_SubmitForm', {
      keyValue: 'mod-1',
      entity: { UrlAddress: '/x' },
    });
    expect(res2.status).toBe(200);
    expect(upstreamPayload('Module_SubmitForm')).toEqual({
      keyValue: 'mod-1',
      entity: { UrlAddress: '/x' },
    });
  });
});

describe('dot2441 ModuleButton_SubmitForm BFF ép required gốc', () => {
  const VALID = { ModuleId: 'mod-1', Name: 'Thêm', Code: 'add', zt: 'true' };

  it('tạo mới thiếu/rỗng Name/Code/ModuleId -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { Name: 'Thêm', Code: 'add' } },
      { entity: { ModuleId: 'mod-1', Code: 'add' } },
      { entity: { ModuleId: 'mod-1', Name: 'Thêm' } },
      { entity: { ...VALID, ModuleId: '  ' } },
      { entity: { ...VALID, Name: '' } },
      { entity: { ...VALID, Code: 5 } },
      { ...VALID },
    ]) {
      const res = await post('ModuleButton_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/zt lạ/px lệch -> 400; hợp lệ qua + trim', async () => {
    for (const body of [
      { keyValue: 'btn-1', entity: { Name: '' } },
      { keyValue: 'btn-1', entity: { Code: ' ' } },
      { keyValue: 'btn-1', entity: { ModuleId: '' } },
      { keyValue: 'btn-1', entity: { zt: 'maybe' } },
      { keyValue: 'btn-1', entity: { px: 'x' } },
      { keyValue: true, entity: { ...VALID } },
    ]) {
      const res = await post('ModuleButton_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();

    const res = await post('ModuleButton_SubmitForm', {
      entity: { ...VALID, Name: ' Thêm ', Code: ' add ' },
    });
    expect(res.status).toBe(200);
    expect(upstreamPayload('ModuleButton_SubmitForm')).toEqual({
      entity: { ...VALID, Name: 'Thêm', Code: 'add' },
    });
  });
});

describe('dot2441 lưới ModuleButton typed fail-closed', () => {
  it('ModuleButton_GetGridJson đăng ký typed; dòng rác bị chặn', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'ModuleButton_GetGridJson',
    );
    const schema = basePagedSchemaForAction('ModuleButton_GetGridJson');
    const row = {
      Id: 'btn-1',
      ModuleId: 'mod-1',
      Name: 'Thêm',
      Code: 'add',
      UrlAddress: null,
      Description: null,
      CreatorCode: '000000',
      CreateTime: '2026-12-24T00:00:00',
      LastModifierCode: null,
      LastModifyTime: null,
      zt: '1',
      px: 1,
      IsOpenToOrg: true,
    };
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([{}]).success).toBe(false);
    expect(schema.safeParse([{ ...row, Id: 5 }]).success).toBe(false);
    expect(schema.safeParse([{ ...row, px: '1' }]).success).toBe(false);
  });
});
