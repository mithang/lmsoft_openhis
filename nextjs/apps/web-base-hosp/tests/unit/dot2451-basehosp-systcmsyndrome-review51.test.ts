import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2451 review vòng 51 (SysTCMSyndrome A490 Index/A491 Form
 * view thật root Views/SysTCMSyndrome + Areas/Settlement):
 * Form gốc Tổ chức* (OrganizeId select cây tổ chức), Tên*
 * (zhmc), Mã* (zhCode), Mã đầu chữ* (py, tự suy từ Tên), Mã
 * Wubi (wb), Thứ tự (px text), Trạng thái zt checkbox Hiệu lực
 * mặc định tích; Index tìm Tên/Mã/Mã đầu chữ, Tạo mới/Sửa
 * (không Xóa), cột Tên/Mã/Mã đầu chữ/Mã Wubi/Cho phép sửa
 * (formatter suy từ OrganizeId '*'/rỗng)/Hiệu lực/audit/Thứ tự,
 * sửa bị chặn khi AllowEdit toggle-off. Controller gốc chỉ ép
 * OrganizeId là cơ sở y tế + zt "true"->"1" còn lại "0" lặng
 * lẽ, không kiểm required. HOSP.API SysTCMSyndrome_SubmitForm
 * (BaseController.Catalog.cs) KeyInt(keyValue/id) + Ent overlay
 * entity cũ khi sửa + ApplyFlag zt + ForceIdentity(OrganizeId
 * từ envelope phiên, client không khai được qua sanitize) +
 * IsMedicalOrganize, KHÔNG Require trường nào; repo
 * SysTCMSyndromeRepo.SubmitForm chỉ chặn trùng zhCode (null/
 * rỗng không khớp equality nên lọt), tạo mới Insert thẳng
 * (zhmc/zhCode/py null lọt xt_zyzh, mất tra cứu chứng hậu),
 * sửa Update toàn entity (explicit rỗng xóa Tên/Mã/Mã đầu chữ
 * cũ, wb/px/zt lệch dạng lọt Ent/ApplyFlag thành "0" lặng lẽ,
 * keyValue<=0 rơi nhánh tạo mới nhưng ApplyFlag/ForceIdentity
 * coi là sửa). Lưới SysTCMSyndrome_GetGridJson trả Paged
 * (List<SysTCMSyndromeEntity>, lọc OrganizeId='*' hoặc org
 * phiên, tìm zhCode/zhmc/py) còn record lỏng dù form 'row' đã
 * typed dot-2365. Nhãn Next Tên chứng hậu/Mã chứng hậu/Mã ngũ
 * bút/Trạng thái lệch Index/Form gốc Tên/Mã/Mã Wubi/Hiệu lực.
 * callBase mock: không upstream/DB/login thật.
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
      body: JSON.stringify({ action: 'SysTCMSyndrome_SubmitForm', ...body }),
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
  expect(action).toBe('SysTCMSyndrome_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2451 SysTCMSyndrome_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã/Mã đầu chữ -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { zhCode: 'ZH01', py: 'TT' } },
      { entity: { zhmc: 'Thận hư', py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01' } },
      { entity: { zhmc: '  ', zhCode: 'ZH01', py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: '', py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01', py: ' ' } },
      { entity: { zhmc: 123, zhCode: 'ZH01', py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: ['ZH01'], py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01', py: null } },
      { zhmc: 'Thận hư', zhCode: 'ZH01', py: 'TH' },
      { entity: 'Thận hư' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/wb-px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: '7', entity: { zhmc: '' } },
      { keyValue: '7', entity: { zhCode: '  ' } },
      { keyValue: '7', entity: { py: '' } },
      { keyValue: '7', entity: { zhmc: 5 } },
      { keyValue: '7', entity: { zhCode: 5 } },
      { keyValue: '7', entity: { py: 5 } },
      // zhmc/zhCode/py null bị sanitizeBasePayload bỏ thành vắng
      // mặt (overlay giữ cũ) nên không thuộc nhóm explicit-rỗng.
      { keyValue: '7', entity: { wb: 5 } },
      { keyValue: '7', entity: { wb: ['WB'] } },
      { keyValue: '7', entity: { px: 1.5 } },
      { keyValue: '7', entity: { px: 'abc' } },
      { keyValue: '7', entity: { px: '1.5' } },
      { keyValue: '7', entity: { px: 2147483648 } },
      { keyValue: '7', entity: { zt: 'yes' } },
      { keyValue: '7', entity: { zt: 2 } },
      { keyValue: '7', entity: { zhId: '8' } },
      { keyValue: '7', entity: { zhId: 8 } },
      { entity: { zhId: '7', zhmc: 'X', zhCode: 'X', py: 'X' } },
      { keyValue: '7', id: '8', entity: { zhmc: 'X' } },
      { keyValue: '0', entity: { zhmc: 'X', zhCode: 'X', py: 'X' } },
      { keyValue: '-1', entity: { zhmc: 'X', zhCode: 'X', py: 'X' } },
      { keyValue: 'abc', entity: { zhmc: 'X', zhCode: 'X', py: 'X' } },
      { keyValue: 7.5, entity: { zhmc: 'X', zhCode: 'X', py: 'X' } },
      { KEYVALUE: true, entity: { zhmc: 'X', zhCode: 'X', py: 'X' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên/Mã/Mã đầu chữ/Wubi, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        zhmc: '  Thận hư  ',
        zhCode: ' ZH01 ',
        py: ' TH ',
        wb: ' WB01 ',
        px: '3',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      zhmc: 'Thận hư',
      zhCode: 'ZH01',
      py: 'TH',
      wb: 'WB01',
      px: 3,
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; wb rỗng xóa chủ đích, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' 7 ',
      entity: { zhId: '7', wb: '', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('7');
    expect(payload.entity).toEqual({ zhId: 7, wb: '', px: 0, zt: false });
  });

  it('khóa số nguyên + khóa khác hoa/thường vẫn là sửa, không tạo mới', async () => {
    const res = await post({ KeyValue: 7, entity: { zt: '0' } });
    expect(res.status).toBe(200);
    expect(upstream().KeyValue).toBe(7);
  });
});

describe('dot2451 lưới SysTCMSyndrome typed fail-closed', () => {
  const row = {
    zhId: 7,
    OrganizeId: 'org-1',
    zhCode: 'ZH01',
    zhmc: 'Thận hư',
    py: 'TH',
    wb: 'WB01',
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: 3,
  };

  it('SysTCMSyndrome_GetGridJson entity đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('SysTCMSyndrome_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          OrganizeId: '*',
          zhCode: null,
          zhmc: null,
          py: null,
          wb: null,
          px: null,
          zt: null,
        },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, zhId: '7' }],
      [{ ...row, zhId: 7.5 }],
      [{ ...row, OrganizeId: 5 }],
      [{ ...row, zhmc: 5 }],
      [{ ...row, zhCode: 5 }],
      [{ ...row, py: 5 }],
      [{ ...row, wb: 5 }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['7'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang chung-hau-dong-y nhãn đúng Index/Form gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'zhmc', label: 'Tên'");
    expect(page).toContain("{ name: 'zhCode', label: 'Mã'");
    expect(page).toContain("{ name: 'py', label: 'Mã đầu chữ'");
    expect(page).toContain("{ name: 'wb', label: 'Mã Wubi', placeholder: '' }"); // dot-2579 placeholder rỗng gốc
    expect(page).toContain("{ name: 'AllowEdit', label: 'Cho phép sửa'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Tên chứng hậu'");
    expect(page).not.toContain("label: 'Mã chứng hậu'");
    expect(page).not.toContain("label: 'Mã ngũ bút'");
    expect(page).not.toContain("label: 'Trạng thái'");
    // Thứ tự form gốc (trừ Tổ chức do phiên ép): Tên/Mã/Mã đầu
    // chữ/Wubi/Thứ tự/Hiệu lực; AllowEdit chỉ cột lưới.
    const order = ['zhmc', 'zhCode', 'py', 'wb', 'px', 'zt'].map((n) =>
      page.indexOf(`{ name: '${n}'`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
