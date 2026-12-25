import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2454 review vòng 52 (SysGlobalConfig A458 Index/A459 Form
 * view thật Areas/Sys/Views/SysGlobalConfig): Form gốc Tên*
 * (Name), Mã* (Code), Giá trị* (Value), Mô tả (Memo), Thứ tự
 * (px text), Trạng thái zt checkbox Hiệu lực mặc định tích;
 * Index tìm Tên/Mã, Tạo mới/Sửa (không Xóa), cột
 * Tên/Mã/Giá trị/Mô tả/Thứ tự/Hiệu lực/Thời gian tạo/Thời gian
 * sửa cuối, sort CreateTime desc. Controller gốc chỉ ép zt
 * "true"->"1" còn lại "0" lặng lẽ, không kiểm required.
 * HOSP.API SysGlobalConfig_SubmitForm (BaseController.Catalog.cs)
 * Key(keyValue/id) + Ent overlay entity cũ khi sửa + ApplyFlag
 * zt + ForceIdentity, KHÔNG Require trường nào;
 * SysGlobalConfigRepo chỉ chặn trùng Code (null/rỗng không khớp
 * equality nên lọt), tạo mới Insert thẳng (Name/Code/Value null
 * lọt Sys_GlobalConfig, cấu hình mất tra cứu theo Code), sửa
 * Update toàn entity (explicit rỗng xóa Tên/Mã/Giá trị cũ,
 * Memo/px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ).
 * Lưới SysGlobalConfig_GetGridJson trả IList<SysGlobalConfig
 * Entity> mảng trần (repo GetList select *, tìm Name/Code)
 * còn record lỏng dù form 'row' đã typed dot-2365. Nhãn Next
 * Tên cấu hình/Mã cấu hình/Ghi chú/Trạng thái lệch Index/Form
 * gốc Tên/Mã/Mô tả/Hiệu lực. Giá trị cấu hình có thể nhạy cảm:
 * test chỉ dùng giá trị mẫu tổng hợp, lỗi validator không echo
 * giá trị. callBase mock: không upstream/DB/login thật.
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
      body: JSON.stringify({ action: 'SysGlobalConfig_SubmitForm', ...body }),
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
  expect(action).toBe('SysGlobalConfig_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2454 SysGlobalConfig_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã/Giá trị -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { Code: 'CFG01', Value: 'gia-tri-mau' } },
      { entity: { Name: 'Cấu hình mẫu', Value: 'gia-tri-mau' } },
      { entity: { Name: 'Cấu hình mẫu', Code: 'CFG01' } },
      { entity: { Name: '  ', Code: 'CFG01', Value: 'gia-tri-mau' } },
      { entity: { Name: 'Cấu hình mẫu', Code: '', Value: 'gia-tri-mau' } },
      { entity: { Name: 'Cấu hình mẫu', Code: 'CFG01', Value: ' ' } },
      { entity: { Name: 123, Code: 'CFG01', Value: 'gia-tri-mau' } },
      { entity: { Name: 'Cấu hình mẫu', Code: ['CFG01'], Value: 'x' } },
      { entity: { Name: 'Cấu hình mẫu', Code: 'CFG01', Value: 5 } },
      { entity: { Name: 'Cấu hình mẫu', Code: 'CFG01', Value: null } },
      { Name: 'Cấu hình mẫu', Code: 'CFG01', Value: 'gia-tri-mau' },
      { entity: 'Cấu hình mẫu' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/Memo-px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: 'cfg-1', entity: { Name: '' } },
      { keyValue: 'cfg-1', entity: { Code: '  ' } },
      { keyValue: 'cfg-1', entity: { Value: '' } },
      { keyValue: 'cfg-1', entity: { Name: 5 } },
      { keyValue: 'cfg-1', entity: { Code: 5 } },
      { keyValue: 'cfg-1', entity: { Value: ['x'] } },
      // Name/Code/Value null bị sanitizeBasePayload bỏ thành vắng
      // mặt (overlay giữ cũ) nên không thuộc nhóm explicit-rỗng.
      { keyValue: 'cfg-1', entity: { Memo: 5 } },
      { keyValue: 'cfg-1', entity: { Memo: ['mo-ta'] } },
      { keyValue: 'cfg-1', entity: { px: 1.5 } },
      { keyValue: 'cfg-1', entity: { px: 'abc' } },
      { keyValue: 'cfg-1', entity: { px: '1.5' } },
      { keyValue: 'cfg-1', entity: { px: 2147483648 } },
      { keyValue: 'cfg-1', entity: { zt: 'yes' } },
      { keyValue: 'cfg-1', entity: { zt: 2 } },
      { keyValue: 'cfg-1', entity: { Id: 'cfg-2' } },
      { keyValue: 'cfg-1', entity: { Id: 5 } },
      {
        entity: {
          Id: 'cfg-1',
          Name: 'X',
          Code: 'CFG01',
          Value: 'gia-tri-mau',
        },
      },
      { keyValue: 'cfg-1', id: 'cfg-2', entity: { Name: 'X' } },
      { keyValue: 5, entity: { Name: 'X', Code: 'CFG01', Value: 'x' } },
      { KEYVALUE: true, entity: { Name: 'X', Code: 'CFG01', Value: 'x' } },
      { keyValue: ['cfg-1'], entity: { Name: 'X' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên/Mã/Giá trị/Mô tả, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        Name: '  Cấu hình mẫu  ',
        Code: ' CFG01 ',
        Value: ' gia-tri-mau ',
        Memo: ' mô tả mẫu ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      Name: 'Cấu hình mẫu',
      Code: 'CFG01',
      Value: 'gia-tri-mau',
      Memo: 'mô tả mẫu',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; Memo rỗng xóa chủ đích, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' cfg-1 ',
      entity: { Id: 'cfg-1', Memo: '', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('cfg-1');
    expect(payload.entity).toEqual({
      Id: 'cfg-1',
      Memo: '',
      px: 0,
      zt: false,
    });
  });

  it('khóa khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyValue: 'cfg-1', entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyValue).toBe('cfg-1');
  });
});

describe('dot2454 lưới SysGlobalConfig typed fail-closed', () => {
  const row = {
    Id: 'cfg-1',
    Name: 'Cấu hình mẫu',
    Code: 'CFG01',
    Value: 'gia-tri-mau',
    Memo: 'mô tả mẫu',
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: 3,
  };

  it('SysGlobalConfig_GetGridJson entity đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('SysGlobalConfig_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          Name: null,
          Code: null,
          Value: null,
          Memo: null,
          px: null,
          zt: null,
        },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, Id: 5 }],
      [{ ...row, Id: '  ' }],
      [{ ...row, Name: 5 }],
      [{ ...row, Code: 5 }],
      [{ ...row, Value: 5 }],
      [{ ...row, Memo: 5 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['cfg-1'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang cau-hinh-toan-cuc nhãn đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(
        process.cwd(),
        'src/app/he-thong/cau-hinh-toan-cuc/page.tsx',
      ),
      'utf8',
    );
    expect(page).toContain("{ name: 'Name', label: 'Tên'");
    expect(page).toContain("{ name: 'Code', label: 'Mã'");
    expect(page).toContain("{ name: 'Value', label: 'Giá trị'");
    expect(page).toContain("{ name: 'Memo', label: 'Mô tả', placeholder: '' }"); // dot-2580 placeholder gốc
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Tên cấu hình'");
    expect(page).not.toContain("label: 'Mã cấu hình'");
    expect(page).not.toContain("label: 'Ghi chú'");
    expect(page).not.toContain("label: 'Trạng thái'");
    // Thứ tự form/cột gốc: Tên/Mã/Giá trị/Mô tả/Thứ tự/Hiệu lực.
    const order = ['Name', 'Code', 'Value', 'Memo', 'px', 'zt'].map((n) =>
      page.indexOf(`{ name: '${n}'`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
