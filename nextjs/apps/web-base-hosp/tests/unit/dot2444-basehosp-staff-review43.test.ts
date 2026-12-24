import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2444 review vòng 43 (Staff batch 81, A205–A222/A440–A442):
 * Views/Staff/Form.cshtml gốc bắt buộc Tổ chức OrganizeId (API ép
 * org phiên, UI Next không gửi) + Họ tên* Name + Mã nhân viên* gh +
 * Loại giấy tờ* zjlx (wizard chặn zjlx != 1, EnumZjlx chỉ Sfz=1) +
 * Mã đầu chữ* py, Gender select required true/false; tùy chọn
 * DepartmentCode/zc/kflb/zjh/HeadIcon/MobilePhone/Birthday/WeChat/
 * Email/gjybdm/MsEmail/yszydm/Description, mbqx EnumTcfw 1–4,
 * px, checkbox zt Hiệu lực + asLoginUser (chỉ tạo mới), bước 2
 * dutyList csv. HOSP.API Staff_SubmitForm chỉ kiểm Name +
 * OrganizeId (ép phiên) — gọi thẳng /api/base tạo nhân viên thiếu
 * gh/py/zjlx/Gender, zjlx/mbqx/Gender lạ, sửa explicit rỗng xóa
 * gh/py cũ, zt lạ thành "0" lặng lẽ, asLoginUser/dutyList lệch
 * dạng thành false/mã rác. Quan hệ A218–A220: modal gốc luôn gửi
 * dutyList/wardList/zsCode csv ('' = xóa hết) nhưng API vắng mặt
 * duty = no-op thành công giả, ward/consult vắng = xóa hết.
 * Nhãn zt Next "Trạng thái" lệch Index/Form gốc "Hiệu lực".
 * callBase mock: không upstream/DB thật, không login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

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
  callBaseMock.mockResolvedValue('Thao tác thành công.');
});

describe('dot2444 Staff_SubmitForm BFF ép required/enum gốc', () => {
  const VALID = {
    gh: 'NV01',
    Name: 'Nguyễn Văn A',
    py: 'NVA',
    zjlx: '1',
    Gender: 'true',
  };

  it('tạo mới thiếu/rỗng/lệch dạng required -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { ...VALID, gh: undefined } },
      { entity: { ...VALID, Name: undefined } },
      { entity: { ...VALID, py: undefined } },
      { entity: { ...VALID, zjlx: undefined } },
      { entity: { ...VALID, Gender: undefined } },
      { entity: { ...VALID, gh: '   ' } },
      { entity: { ...VALID, Name: 123 } },
      { entity: { ...VALID, py: null } },
      { entity: { ...VALID, zjlx: '2' } },
      { entity: { ...VALID, zjlx: '' } },
      { entity: { ...VALID, Gender: '' } },
      { entity: { ...VALID, Gender: 'yes' } },
      { entity: { ...VALID, Gender: 1 } },
      { ...VALID },
      { entity: 'Nguyễn Văn A' },
    ]) {
      const res = await post('Staff_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/enum-cờ lạ/px-Birthday lệch/tùy chọn lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'staff-1', entity: { gh: '' } },
      { keyValue: 'staff-1', entity: { py: '  ' } },
      { keyValue: 'staff-1', entity: { zjlx: '0' } },
      { keyValue: 'staff-1', entity: { Gender: 'nam' } },
      { keyValue: 'staff-1', entity: { mbqx: '5' } },
      { keyValue: 'staff-1', entity: { mbqx: 0 } },
      { keyValue: 'staff-1', entity: { zt: 'yes' } },
      { keyValue: 'staff-1', entity: { zt: 2 } },
      { keyValue: 'staff-1', entity: { px: '1.5' } },
      { keyValue: 'staff-1', entity: { px: 2147483648 } },
      { keyValue: 'staff-1', entity: { Birthday: '2026-02-30' } },
      { keyValue: 'staff-1', entity: { Birthday: '30/01/2026' } },
      { keyValue: 'staff-1', entity: { Email: 5 } },
      { keyValue: 'staff-1', entity: { Description: [] } },
      { keyValue: 'staff-1', entity: { Id: 'staff-2' } },
      { keyValue: 'staff-1', entity: { Id: '' } },
      { keyValue: 5, entity: { ...VALID } },
      { id: ['staff-1'], entity: { ...VALID } },
      { entity: { ...VALID }, asLoginUser: 'yes' },
      { entity: { ...VALID }, asLoginUser: '' },
      { entity: { ...VALID }, dutyList: { id: 'd1' } },
      { entity: { ...VALID }, dutyList: ['d1', {}] },
      { entity: { ...VALID }, dutyList: true },
    ]) {
      const res = await post('Staff_SubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('hợp lệ tạo/sửa qua, trim + chuẩn hóa; sửa vắng mặt giữ overlay, dutyList vắng mặt giữ gán cũ', async () => {
    const res = await post('Staff_SubmitForm', {
      entity: {
        ...VALID,
        gh: ' NV01 ',
        Name: '  Nguyễn Văn A ',
        Gender: ' FALSE ',
        mbqx: 2,
        px: '3',
        zt: 'true',
        Birthday: '1990-01-02',
        Email: ' a@example.com ',
      },
      asLoginUser: '1',
      dutyList: ' d1, d2 ,d1,, ',
    });
    expect(res.status).toBe(200);
    expect(upstream('Staff_SubmitForm')).toEqual({
      entity: {
        ...VALID,
        Gender: 'false',
        mbqx: '2',
        px: 3,
        zt: 'true',
        Birthday: '1990-01-02',
        Email: 'a@example.com',
      },
      asLoginUser: '1',
      dutyList: 'd1,d2',
    });

    callBaseMock.mockClear();
    const res2 = await post('Staff_SubmitForm', {
      keyValue: 'staff-1',
      entity: { Id: 'staff-1', Email: '', mbqx: '', Birthday: '', zt: '' },
    });
    expect(res2.status).toBe(200);
    expect(upstream('Staff_SubmitForm')).toEqual({
      keyValue: 'staff-1',
      entity: { Id: 'staff-1', Email: '', mbqx: '' },
    });
  });

  it('nhãn zt trang nhân viên đúng Index/Form gốc Hiệu lực', () => {
    const page = readFileSync(
      new URL('../../src/app/to-chuc/nhan-vien/page.tsx', import.meta.url),
      'utf8',
    );
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("{ name: 'zt', label: 'Trạng thái' }");
  });
});

describe('dot2444 Staff quan hệ A218-A220 ép keyValue + list tường minh', () => {
  const CASES = [
    ['Staff_UpdateStaffDuty', 'dutyList'],
    ['Staff_UpdateStaffWard', 'wardList'],
    ['Staff_UpdateStaffConsult', 'zsCode'],
  ] as const;

  it('thiếu keyValue/list hoặc lệch dạng -> 400, không upstream', async () => {
    for (const [action, field] of CASES) {
      for (const body of [
        {},
        { keyValue: 'staff-1' },
        { [field]: 'a,b' },
        { keyValue: '  ', [field]: '' },
        { keyValue: 5, [field]: '' },
        { keyValue: 'staff-1', [field]: null },
        { keyValue: 'staff-1', [field]: { code: 'a' } },
        { keyValue: 'staff-1', [field]: ['a', {}] },
        { keyValue: 'staff-1', [field]: true },
      ]) {
        const res = await post(action, body);
        expect(res.status, `${action} ${JSON.stringify(body)}`).toBe(400);
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('csv hợp lệ + rỗng xóa hết chủ đích qua, chuẩn hóa trim/trùng', async () => {
    for (const [action, field] of CASES) {
      callBaseMock.mockClear();
      const res = await post(action, {
        keyValue: ' staff-1 ',
        [field]: ' a, b ,a,, ',
      });
      expect(res.status, action).toBe(200);
      expect(upstream(action)).toEqual({
        keyValue: 'staff-1',
        [field]: 'a,b',
      });

      callBaseMock.mockClear();
      const res2 = await post(action, { keyValue: 'staff-1', [field]: '' });
      expect(res2.status, action).toBe(200);
      expect(upstream(action)).toEqual({
        keyValue: 'staff-1',
        [field]: '',
      });
    }
  });
});
