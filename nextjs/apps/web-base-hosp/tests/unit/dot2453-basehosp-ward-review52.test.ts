import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2453 review vòng 52 (Ward A500 Index/A501 Form, Views/Ward
 * gốc): Form Tổ chức* (select cây), Tên* bqmc, Mã* bqCode (focus
 * tự sinh GetNewFieldUniqueValue khi tạo), Mã đầu chữ* py (suy từ
 * Tên), Thứ tự px, Trưởng khoa kzr_gh / Y tá trưởng hsz_gh /
 * Trưởng kỹ thuật viên phục hồi chức năng kfzlsz_gh (floating
 * selector Selectzccx xz=1/2/3 điền gh), Trạng thái zt checkbox
 * Hiệu lực mặc định tích; Index tìm Tên/Mã/Mã đầu chữ, Tạo
 * mới/Sửa (không Xóa), cột Tên/Mã/Trưởng khoa/Y tá trưởng/Kỹ
 * thuật viên phục hồi chức năng/Mã đầu chữ/Hiệu lực/audit/Thứ tự
 * (lưới JOIN Sys_Staff.Name vào *_gh). Controller gốc chỉ ép
 * OrganizeId cơ sở y tế + zt "true"->"1" còn lại "0", không kiểm
 * required. HOSP.API Ward_SubmitForm KeyInt + Ent overlay +
 * ApplyFlag + RequireMedicalOrg + ForceIdentity (org phiên,
 * select Tổ chức gốc thay bằng org phiên — residual), KHÔNG
 * Require; SysWardRepo chỉ chặn trùng bqCode + dừng khu khi còn
 * bệnh nhân nội trú, tạo Insert thẳng (bqmc/bqCode/py null lọt
 * xt_bq), sửa Update toàn entity (explicit rỗng xóa cũ, *_gh/
 * px/zt lệch dạng lọt, keyValue<=0 lệch nhánh tạo/sửa). Lưới
 * Ward_GetGridJson Paged(List<SysWardEntity>) + select
 * Ward_Selectzccx List<Getcz> còn record lỏng dù form 'row' đã
 * typed dot-2366 và client ward-head-select đã strict. Nhãn Next
 * Tên khu/Mã khu/Mã trưởng khoa/.../Trạng thái lệch gốc.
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
      body: JSON.stringify({ action: 'Ward_SubmitForm', ...body }),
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
  expect(action).toBe('Ward_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2453 Ward_SubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng Tên/Mã/Mã đầu chữ -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { bqCode: 'BQ01', py: 'KB' } },
      { entity: { bqmc: 'Khu bệnh A', py: 'KBA' } },
      { entity: { bqmc: 'Khu bệnh A', bqCode: 'BQ01' } },
      { entity: { bqmc: '  ', bqCode: 'BQ01', py: 'KBA' } },
      { entity: { bqmc: 'Khu bệnh A', bqCode: '', py: 'KBA' } },
      { entity: { bqmc: 'Khu bệnh A', bqCode: 'BQ01', py: ' ' } },
      { entity: { bqmc: 123, bqCode: 'BQ01', py: 'KBA' } },
      { entity: { bqmc: 'Khu bệnh A', bqCode: ['BQ01'], py: 'KBA' } },
      { entity: { bqmc: 'Khu bệnh A', bqCode: 'BQ01', py: null } },
      { bqmc: 'Khu bệnh A', bqCode: 'BQ01', py: 'KBA' },
      { entity: 'Khu bệnh A' },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('sửa explicit rỗng/*_gh-px-zt lệch/khóa lệch -> 400', async () => {
    for (const body of [
      { keyValue: '7', entity: { bqmc: '' } },
      { keyValue: '7', entity: { bqCode: '  ' } },
      { keyValue: '7', entity: { py: '' } },
      { keyValue: '7', entity: { bqmc: 5 } },
      { keyValue: '7', entity: { bqCode: 5 } },
      { keyValue: '7', entity: { py: 5 } },
      // null bị sanitizeBasePayload bỏ thành vắng mặt (overlay
      // giữ cũ) nên không thuộc nhóm explicit-rỗng.
      { keyValue: '7', entity: { kzr_gh: 5 } },
      { keyValue: '7', entity: { hsz_gh: ['NV01'] } },
      { keyValue: '7', entity: { kfzlsz_gh: true } },
      { keyValue: '7', entity: { px: 1.5 } },
      { keyValue: '7', entity: { px: 'abc' } },
      { keyValue: '7', entity: { px: '1.5' } },
      { keyValue: '7', entity: { px: 2147483648 } },
      { keyValue: '7', entity: { zt: 'yes' } },
      { keyValue: '7', entity: { zt: 2 } },
      { keyValue: '7', entity: { bqId: '8' } },
      { keyValue: '7', entity: { bqId: 8 } },
      { entity: { bqId: '7', bqmc: 'X', bqCode: 'X', py: 'X' } },
      { keyValue: '7', id: '8', entity: { bqmc: 'X' } },
      { keyValue: '0', entity: { bqmc: 'X', bqCode: 'X', py: 'X' } },
      { keyValue: '-1', entity: { bqmc: 'X', bqCode: 'X', py: 'X' } },
      { keyValue: 'abc', entity: { bqmc: 'X', bqCode: 'X', py: 'X' } },
      { keyValue: 7.5, entity: { bqmc: 'X', bqCode: 'X', py: 'X' } },
      { KEYVALUE: true, entity: { bqmc: 'X', bqCode: 'X', py: 'X' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo mới hợp lệ: trim Tên/Mã/Mã đầu chữ/*_gh, px chuỗi -> số', async () => {
    const res = await post({
      entity: {
        bqmc: '  Khu bệnh A  ',
        bqCode: ' BQ01 ',
        py: ' KBA ',
        px: '3',
        kzr_gh: ' NV01 ',
        hsz_gh: 'NV02',
        kfzlsz_gh: ' NV03 ',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream().entity).toEqual({
      bqmc: 'Khu bệnh A',
      bqCode: 'BQ01',
      py: 'KBA',
      px: 3,
      kzr_gh: 'NV01',
      hsz_gh: 'NV02',
      kfzlsz_gh: 'NV03',
      zt: '1',
    });
  });

  it('sửa vắng mặt giữ overlay; *_gh rỗng xóa chủ đích, px 0/zt false giữ', async () => {
    const res = await post({
      keyValue: ' 7 ',
      entity: { bqId: '7', kzr_gh: '', hsz_gh: ' ', px: 0, zt: false },
    });
    expect(res.status).toBe(200);
    const payload = upstream();
    expect(payload.keyValue).toBe('7');
    expect(payload.entity).toEqual({
      bqId: 7,
      kzr_gh: '',
      hsz_gh: '',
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

describe('dot2453 lưới/select Ward typed fail-closed', () => {
  const row = {
    bqId: 7,
    bqCode: 'BQ01',
    bqmc: 'Khu bệnh A',
    OrganizeId: 'org-1',
    py: 'KBA',
    CreatorCode: '000000',
    CreateTime: '2026-01-01 00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    zt: '1',
    px: 3,
    // Lưới JOIN Sys_Staff.Name vào *_gh, form trả gh gốc.
    kzr_gh: 'Nguyen Van A',
    hsz_gh: null,
    kfzlsz_gh: null,
  };

  it('Ward_GetGridJson entity đúng qua, dòng lệch bị chặn', () => {
    const schema = basePagedSchemaForAction('Ward_GetGridJson');
    expect(schema.safeParse([row]).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          bqCode: null,
          bqmc: null,
          py: null,
          px: null,
          zt: null,
          kzr_gh: null,
        },
      ]).success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...row, bqId: '7' }],
      [{ ...row, bqId: 7.5 }],
      [{ ...row, OrganizeId: 5 }],
      [{ ...row, bqmc: 5 }],
      [{ ...row, bqCode: 5 }],
      [{ ...row, py: 5 }],
      [{ ...row, kzr_gh: 5 }],
      [{ ...row, hsz_gh: ['NV02'] }],
      [{ ...row, kfzlsz_gh: true }],
      [{ ...row, px: '3' }],
      [{ ...row, px: 1.5 }],
      [{ ...row, zt: 1 }],
      [{ ...row, CreateTime: null }],
      ['7'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('Ward_Selectzccx Getcz đúng qua, dòng lệch bị chặn', () => {
    const schema = baseRowsSchemaForAction('Ward_Selectzccx');
    expect(
      schema.safeParse([{ gh: 'NV01', Name: 'Nguyen Van A', zc: 'Trưởng khoa' }])
        .success,
    ).toBe(true);
    expect(schema.safeParse([]).success).toBe(true);
    expect(
      schema.safeParse([{ gh: null, Name: null, zc: null }]).success,
    ).toBe(true);
    for (const bad of [
      [{}],
      [{ gh: 5, Name: 'A', zc: 'Trưởng khoa' }],
      [{ gh: 'NV01', Name: 5, zc: 'Trưởng khoa' }],
      [{ gh: 'NV01', Name: 'A', zc: 5 }],
      [{ Name: 'A', zc: 'Trưởng khoa' }],
      ['NV01'],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source: trang khu-phong nhãn/thứ tự form gốc', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/thanh-toan/khu-phong/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'bqmc', label: 'Tên'");
    expect(page).toContain("{ name: 'bqCode', label: 'Mã'");
    expect(page).toContain("{ name: 'py', label: 'Mã đầu chữ'");
    expect(page).toContain("{ name: 'px', label: 'Thứ tự'");
    expect(page).toContain("{ name: 'kzr_gh', label: 'Trưởng khoa', placeholder: '' }");
    expect(page).toContain("{ name: 'hsz_gh', label: 'Y tá trưởng', placeholder: '' }");
    expect(page).toContain(
      "{ name: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng', placeholder: '' }",
    );
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(page).not.toContain("label: 'Tên khu'");
    expect(page).not.toContain("label: 'Mã khu'");
    expect(page).not.toContain("label: 'Mã trưởng khoa'");
    expect(page).not.toContain("label: 'Mã y tá trưởng'");
    expect(page).not.toContain("label: 'Mã trưởng kỹ thuật viên");
    expect(page).not.toContain("label: 'Trạng thái'");
    // Thứ tự form gốc (trừ Tổ chức do phiên ép): Tên/Mã/Mã đầu
    // chữ/Thứ tự/Trưởng khoa/Y tá trưởng/Trưởng KTV PHCN/Hiệu lực.
    const order = [
      'bqmc',
      'bqCode',
      'py',
      'px',
      'kzr_gh',
      'hsz_gh',
      'kfzlsz_gh',
      'zt',
    ].map((n) => page.indexOf(`{ name: '${n}'`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
