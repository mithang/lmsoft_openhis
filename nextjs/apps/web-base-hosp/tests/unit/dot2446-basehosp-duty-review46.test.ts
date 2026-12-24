import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2446 review vòng 46 (Duty A383 Index/A384 Form view thật;
 * A385 Details route chết chờ user ký, không đụng): Areas/Sys/
 * Views/Duty/Form.cshtml gốc bắt buộc Tên* Name + Mã* Code, Mô tả
 * Description tùy chọn, px Thứ tự text, zt checkbox Hiệu lực mặc
 * định tích; Index cột Tên/Mã/Mô tả/Thứ tự/Hiệu lực/CreateTime/
 * LastModifyTime, tìm Tên/Mã, chỉ Tạo mới/Sửa. Controller gốc
 * zt "true"->"1" còn lại "0" lặng lẽ, không kiểm required.
 * HOSP.API Duty_SubmitForm Ent overlay entity cũ khi sửa +
 * ApplyFlag zt + ForceIdentity, KHÔNG Require trường nào; repo
 * chỉ chặn trùng Code (Code null/rỗng không khớp equality) —
 * gọi thẳng /api/base tạo Sys_Duty Tên/Mã null, sửa explicit
 * rỗng xóa Tên/Mã cũ, zt lạ thành "0", px lệch dạng lọt Ent.
 * Lưới Duty_GetGridJson (IList<SysDutyEntity> mảng trần) còn
 * record lỏng, Duty_GetDutyList Node lỏng. Nhãn/thứ tự Next
 * Mã chức vụ trước Tên chức vụ + zt "Trạng thái" lệch Index gốc.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  basePagedSchemaForAction,
  baseRowsSchemaForAction,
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

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'Duty_SubmitForm', ...body }),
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
  expect(action).toBe('Duty_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2446 Duty_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { Name: 'Bác sĩ' } },
      { entity: { Code: 'BS' } },
      { entity: { Name: '  ', Code: 'BS' } },
      { entity: { Name: 'Bác sĩ', Code: '' } },
      { entity: { Name: 123, Code: 'BS' } },
      { entity: { Name: 'Bác sĩ', Code: ['BS'] } },
      { entity: { Name: null, Code: 'BS' } },
      { Name: 'Bác sĩ', Code: 'BS' },
      { entity: 'BS' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/zt-px-Description lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'duty-1', entity: { Name: '' } },
      { keyValue: 'duty-1', entity: { Code: '  ' } },
      { keyValue: 'duty-1', entity: { Name: 5 } },
      { keyValue: 'duty-1', entity: { Description: 5 } },
      { keyValue: 'duty-1', entity: { Description: { x: 1 } } },
      { keyValue: 'duty-1', entity: { zt: 'yes' } },
      { keyValue: 'duty-1', entity: { zt: 2 } },
      { keyValue: 'duty-1', entity: { px: '1.5' } },
      { keyValue: 'duty-1', entity: { px: 2147483648 } },
      { keyValue: 'duty-1', entity: { px: true } },
      { keyValue: 'duty-1', entity: { Id: 'duty-khac' } },
      { keyValue: 'duty-1', id: 'duty-2', entity: { Name: 'X' } },
      { keyValue: 123, entity: { Name: 'X', Code: 'BS' } },
      { KEYVALUE: 123, entity: { Name: 'X', Code: 'BS' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên/Mã, px chuỗi số -> số, zt giữ', async () => {
    const res = await post({
      entity: {
        Name: '  Bác sĩ  ',
        Code: ' BS ',
        Description: 'Khám bệnh',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      Name: 'Bác sĩ',
      Code: 'BS',
      Description: 'Khám bệnh',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay: chỉ zt/px rỗng bỏ như vắng mặt', async () => {
    const res = await post({
      keyValue: ' duty-1 ',
      entity: { Id: 'duty-1', zt: '0', px: '', Description: '' },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('duty-1');
    expect(payload.entity).toEqual({
      Id: 'duty-1',
      zt: '0',
      Description: '',
    });
  });

  it('khóa khác hoa/thường (KeyValue) vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyValue: 'duty-1', entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyValue).toBe('duty-1');
  });
});

describe('dot2446 lưới Duty typed fail-closed', () => {
  const row = {
    Id: 'duty-1',
    Name: 'Bác sĩ',
    Code: 'BS',
    Description: null,
    px: null,
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
  };

  it('Duty_GetGridJson mảng trần đúng entity qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('Duty_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, Id: '  ' }],
      [{ ...row, px: '3' }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['duty-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('Duty_GetDutyList Node đúng spec qua, node lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction('Duty_GetDutyList');
    const node = {
      id: 'duty-1',
      text: 'Bác sĩ',
      value: 'BS',
      parentId: null,
      isexpand: true,
      complete: true,
      showcheck: true,
      checkstate: 1,
      hasChildren: false,
      img: null,
      Ex1: null,
      Code: null,
      Ex3: null,
    };
    expect(schema.safeParse([node]).success).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...node, id: null }],
      [{ ...node, checkstate: '1' }],
      [{ ...node, checkstate: -1 }],
      [{ ...node, isexpand: 'true' }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang chuc-vu nhãn/thứ tự đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/chuc-vu/page.tsx'),
      'utf8',
    );
    const nameAt = page.indexOf("{ name: 'Name', label: 'Tên'");
    const codeAt = page.indexOf("{ name: 'Code', label: 'Mã'");
    expect(nameAt).toBeGreaterThanOrEqual(0);
    expect(codeAt).toBeGreaterThan(nameAt);
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Trạng thái'");
  });
});
