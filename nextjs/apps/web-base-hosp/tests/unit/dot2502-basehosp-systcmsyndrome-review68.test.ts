import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2502 review vòng 68 slice 2 (SysTCMSyndrome A490 Index/
 * A491 Form, Views/SysTCMSyndrome gốc thật): Index tìm
 * Tên/Mã/Mã đầu chữ, cột Tên/Mã/Mã đầu chữ/Mã Wubi/Cho phép sửa
 * (formatter suy OrganizeId '*'/rỗng)/Hiệu lực/audit/Thứ tự px
 * CUỐI, Tạo mới/Sửa (không Xóa, sửa chặn AllowEdit toggle-off);
 * Form Tổ chức/Tên/Mã/Mã đầu chữ (bắt buộc)/Mã Wubi/Thứ tự px TRƯỚC
 * Trạng thái zt checkbox Hiệu lực. DB demo xt_zyzh 0 dòng là
 * thật — lưới rỗng phải rõ nghĩa, không fake dữ liệu.
 * HOSP.API BaseController.Catalog.cs: GetGridJson Page(r,
 * "CreateTime desc") + Keyword(r) (keyword/keyWord/key ưu tiên
 * lặng lẽ, P() ép mảng/bool/số thành chuỗi, page/rows rác ép
 * thầm, rows>500 cắt 500), repo lọc OrganizeId='*' hoặc org
 * phiên tìm zhCode/zhmc/py; GetFormJson FindEntity(KeyInt(r))
 * (keyValue/id, thiếu khóa -> row null giả); SubmitForm Ent
 * overlay + ApplyFlag zt + ForceIdentity(OrganizeId/Creator/
 * LastModifier từ phiên) + repo Create()/Modify() đóng dấu
 * CreateTime/LastModifyTime — nhưng entity client khai
 * CreateTime/LastModifyTime vẫn lên upstream (tạo mới
 * LastModifyTime giả lọt Insert vì Create() không set), alias
 * entity trùng khác hoa/thường lệch giá trị Ent/Newtonsoft
 * last-wins mơ hồ, field lạ (AllowEdit...) Ent bỏ qua lặng lẽ.
 * Validator submit dot-2451 đã ép required/wb/px/zt/khóa; vòng
 * này thêm validator đọc + cắt audit/OrganizeId client + khóa
 * alias nhất quán + chặn field lạ + typed lưới chặt đúng
 * runtime (OrganizeId lưới không null/rỗng do lọc SQL, zhId
 * identity dương) không chặt hơn legacy (zhmc/zhCode/py/wb/zt/
 * px/audit-code null vẫn qua). callBase mock: không upstream/
 * DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction, baseRowSchemaForAction } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function cookie(): string {
  const { id } = createSession(operator);
  return `${SESSION_COOKIE}=${id}`;
}

function get(
  action: string,
  params: Record<string, string>,
): Promise<Response> {
  const qs = new URLSearchParams({ action, ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: cookie() },
    }),
  );
}

function post(body: Record<string, unknown>): Promise<Response> {
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      headers: { cookie: cookie(), 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'SysTCMSyndrome_SubmitForm', ...body }),
    }),
  );
}

function upstream(action: string, kind: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, ctx, calledKind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(called).toBe(action);
  expect(ctx.organizeId).toBe('org-top');
  expect(calledKind).toBe(kind);
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('dot-2502 SysTCMSyndrome validator BFF đọc', () => {
  it('A490 GetGridJson hợp lệ: trim keyword, page/rows chuẩn, bỏ field lạ', async () => {
    const res = await get('SysTCMSyndrome_GetGridJson', {
      keyword: '  Thận ',
      page: '1',
      rows: '20',
      sidx: 'zhCode',
      zt: '0',
      organizeId: 'org-khac',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysTCMSyndrome_GetGridJson', 'paged')).toEqual({
      keyword: 'Thận',
      page: 1,
      rows: 20,
    });
  });

  it('A490 GetGridJson rỗng thật (0 dòng) qua nguyên trạng', async () => {
    const res = await get('SysTCMSyndrome_GetGridJson', {
      page: '1',
      rows: '20',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysTCMSyndrome_GetGridJson', 'paged')).toEqual({
      page: 1,
      rows: 20,
    });
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      data: { rows: [], total: 0, records: 0 },
    });
  });

  it('A490 keyword alias lệch/quá dài, page/rows rác -> 400 không upstream', async () => {
    for (const params of [
      { keyword: 'Thận', keyWord: 'Tỳ' },
      { keyword: 'Thận', key: 'Tỳ' },
      { keyWord: 'Thận', KEY: 'Tỳ' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: '-1' },
      { page: 'abc' },
      { page: '1.5' },
      { rows: '0' },
      { rows: '501' },
      { rows: 'abc' },
    ] as Record<string, string>[]) {
      const res = await get('SysTCMSyndrome_GetGridJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('A490 keyword alias nhất quán gộp một keyword', async () => {
    const res = await get('SysTCMSyndrome_GetGridJson', {
      keyword: ' Thận ',
      keyWord: 'Thận',
      page: '2',
      rows: '20',
    });
    expect(res.status).toBe(200);
    expect(upstream('SysTCMSyndrome_GetGridJson', 'paged')).toEqual({
      keyword: 'Thận',
      page: 2,
      rows: 20,
    });
  });

  it('A491 GetFormJson khóa hợp lệ chỉ giữ keyValue; thiếu/lệch khóa -> 400', async () => {
    callBaseMock.mockResolvedValue({ zhId: 7 });
    const ok = await get('SysTCMSyndrome_GetFormJson', {
      keyValue: '7',
      keyword: 'Thận',
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysTCMSyndrome_GetFormJson', 'row')).toEqual({
      keyValue: 7,
    });

    callBaseMock.mockClear();
    for (const params of [
      {},
      { keyValue: '' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: 'abc' },
      { keyValue: '7', id: '8' },
      { KEYVALUE: '7', Id: '8' },
    ] as Record<string, string>[]) {
      const res = await get('SysTCMSyndrome_GetFormJson', params);
      expect(res.status, JSON.stringify(params)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2502 SysTCMSyndrome submit cắt audit + khóa alias', () => {
  it('tạo mới cắt audit-date/OrganizeId client khai mọi hoa/thường', async () => {
    callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
    const res = await post({
      entity: {
        zhmc: 'Thận hư',
        zhCode: 'ZH01',
        py: 'TH',
        CreateTime: '1999-01-01',
        lastmodifytime: '1999-01-02',
        CreatorCode: 'gia',
        LASTMODIFIERCODE: 'gia',
        OrganizeId: 'org-khac',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysTCMSyndrome_SubmitForm', 'ack').entity).toEqual({
      zhmc: 'Thận hư',
      zhCode: 'ZH01',
      py: 'TH',
    });
  });

  it('sửa cắt audit client, giữ overlay vắng mặt', async () => {
    callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
    const res = await post({
      keyValue: '7',
      entity: { zt: '0', CreateTime: '1999-01-01', LastModifyTime: '1999-01-02' },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysTCMSyndrome_SubmitForm', 'ack').entity).toEqual({
      zt: '0',
    });
  });

  it('alias entity trùng lệch giá trị / field lạ -> 400 không upstream', async () => {
    for (const body of [
      { entity: { zhmc: 'Thận hư', ZHMC: 'Tỳ hư', zhCode: 'ZH01', py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01', ZHCODE: 'ZH02', py: 'TH' } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01', py: 'TH', PY: 'XX' } },
      { keyValue: '7', entity: { wb: 'A', WB: 'B' } },
      { keyValue: '7', entity: { px: 1, PX: 2 } },
      { keyValue: '7', entity: { zt: '1', ZT: '0' } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01', py: 'TH', AllowEdit: true } },
      { entity: { zhmc: 'Thận hư', zhCode: 'ZH01', py: 'TH', foo: 'x' } },
      // entity/Entity trùng khác hoa/thường: backend bind
      // case-insensitive last-wins mơ hồ, validator chỉ thấy một.
      {
        entity: { zhmc: 'Thận hư', zhCode: 'ZH01', py: 'TH' },
        Entity: { zhmc: 'Tỳ hư', zhCode: 'ZH02', py: 'TH' },
      },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('alias entity trùng nhất quán gộp khóa chuẩn, required gốc vẫn ép', async () => {
    callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
    const res = await post({
      entity: {
        ZHMC: ' Thận hư ',
        zhmc: 'Thận hư',
        zhCode: 'ZH01',
        py: 'TH',
        PX: '3',
        px: 3,
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysTCMSyndrome_SubmitForm', 'ack').entity).toEqual({
      zhmc: 'Thận hư',
      zhCode: 'ZH01',
      py: 'TH',
      px: 3,
    });

    callBaseMock.mockClear();
    const missing = await post({ entity: { zhmc: 'Thận hư', zhCode: 'ZH01' } });
    expect(missing.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2502 lưới SysTCMSyndrome typed đúng runtime + trang gốc', () => {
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

  it('lưới: OrganizeId null/rỗng, zhId 0/âm bị chặn; legacy null còn lại qua', () => {
    const schema = basePagedSchemaForAction('SysTCMSyndrome_GetGridJson');
    expect(schema.safeParse({ rows: [], total: 0, page: 1, records: 0 }).success).toBe(true);
    expect(schema.safeParse([row]).success).toBe(true);
    expect(schema.safeParse([{ ...row, AllowEdit: true }]).success).toBe(true);
    expect(
      schema.safeParse([
        {
          ...row,
          OrganizeId: '*',
          zhCode: null,
          zhmc: null,
          py: null,
          wb: null,
          CreatorCode: null,
          px: null,
          zt: null,
        },
      ]).success,
    ).toBe(true);
    for (const bad of [
      [{ ...row, OrganizeId: null }],
      [{ ...row, OrganizeId: '' }],
      [{ ...row, OrganizeId: '  ' }],
      [{ ...row, zhId: 0 }],
      [{ ...row, zhId: -1 }],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('form row: FindEntity không lọc org nên OrganizeId null vẫn qua', () => {
    const schema = baseRowSchemaForAction('SysTCMSyndrome_GetFormJson');
    expect(schema.safeParse({ ...row, OrganizeId: null }).success).toBe(true);
    // data null (không thấy bản ghi) do envelope giữ nguyên,
    // schema row chỉ kiểm bản ghi thật.
  });

  it('source: cột px cuối lưới, px form trước zt, empty-state rõ không fake', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx'),
      'utf8',
    );
    // Cột lưới gốc: Tên/Mã/Mã đầu chữ/Mã Wubi/Cho phép sửa/Hiệu
    // lực/audit/Thứ tự cuối; px form hideInTable trước zt, px
    // cột hideInForm cuối (tiền lệ dot-2495).
    expect(page).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }", // dot-2579
    );
    expect(page).toContain("{ name: 'px', label: 'Thứ tự', hideInForm: true }");
    const colOrder = [
      'zhmc', 'zhCode', 'py', 'wb', 'AllowEdit', 'zt',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime',
    ].map((n) => page.indexOf(`{ name: '${n}'`));
    expect(colOrder.every((i) => i >= 0)).toBe(true);
    expect([...colOrder].sort((a, b) => a - b)).toEqual(colOrder);
    expect(page.lastIndexOf("{ name: 'px'")).toBeGreaterThan(
      page.indexOf("{ name: 'LastModifyTime'"),
    );
    // Empty-state: lưới trống = chưa có bản ghi/từ khóa không
    // khớp, hướng dẫn Thêm mới, khẳng định không dữ liệu mẫu.
    expect(page).toContain('Lưới trống nghĩa là chưa có chứng hậu');
    expect(page).toContain('không có dữ liệu mẫu');
    expect(page).toContain('Thêm mới');
  });
});
