import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2496 review vòng 66 slice 2 (ChargeCategory A365 Index/
 * A366 Form, Views gốc thật; A367 Details kế thừa chờ user ký,
 * không đụng): Index gốc cây GetTreeGridJson {keyword "Tên",
 * organizeId, zt select Tất cả/Vô hiệu 0/Hiệu lực 1 mặc định 1}
 * cột Tên/Mã/Cờ ngoại trú-nội trú/Loại nhóm lớn/Phân loại sở
 * thuộc/Thuế suất/Hiệu lực (toggle UpdateZt dlId+zt 0/1)/Người
 * tạo/Thời gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự, nút Tạo
 * mới "Thêm nhóm lớn"/Sửa "Sửa nhóm lớn" (chưa chọn dòng chặn
 * "Vui lòng chọn một bản ghi"). Form gốc Tổ chức* + Tên* + Mã* +
 * Mã đầu chữ* + Loại nhóm lớn* (dllb 1/2/3) + Nhóm lớn cấp trên
 * (ParentId select GetTreeSelectJson?treeidFieldName=dlId) +
 * Phân loại sở thuộc (fjCode required 1001-1007) + 3 select báo
 * cáo/quyết toán (GetTreeSelectJson mặc định Code) + Cờ ngoại
 * trú/nội trú* 0/1/2 + Thứ tự + Thuế suất (tối đa 4 thập phân,
 * rỗng -> 0) + Trạng thái zt checkbox Hiệu lực; sửa nạp
 * GetFormJson?keyValue. SubmitForm đã có validator BFF
 * dot-2457/2476, cây options typed dot-2430, form row typed
 * dot-2368. Còn thiếu: (1) đọc/ghi phụ chưa validator —
 * GetTreeGridJson zt lạ ('2'/'%') lọc repo thành lưới rỗng giả,
 * keyword alias keyword/keyWord/key lệch nhau Keyword(r) ưu
 * tiên lặng lẽ, page/rows rác ép thầm; GetFormJson thiếu/lệch
 * khóa KeyInt null -> row null giả; GetTreeSelectJson
 * treeidFieldName lạ ('code' thường) API coi khác "Code" là
 * nhánh dlId lặng lẽ — select báo cáo lưu dlId thay dlCode;
 * UpdateZt zt bất kỳ ghi thẳng entity.zt, dlId/keyValue lệch
 * nhau PInt ưu tiên lặng lẽ. (2) lưới GetTreeGridJson typed
 * bằng schema form nên field cây TreeRow id/parentId/isLeaf/
 * expanded/hasChildren sai kiểu/lệch dlId-ParentId vẫn qua.
 * (3) trang Next cột lưới thừa py/ParentId/3 mã báo cáo (gốc
 * không có, CommonLibrary sfdl đã hideInTable), thứ tự cột lệch
 * gốc, zt nhãn "Trạng thái" lệch cột gốc "Hiệu lực".
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { basePagedSchemaForAction } from '@/lib/base-api';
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

function post(
  action: string,
  body: Record<string, unknown>,
): Promise<Response> {
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      headers: { cookie: cookie(), 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...body }),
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
  callBaseMock.mockResolvedValue([]);
});

describe('dot-2496 ChargeCategory validator BFF đọc/toggle', () => {
  it('A365 GetTreeGridJson hợp lệ: trim keyword, zt/page/rows chuẩn, bỏ field lạ', async () => {
    const res = await get('ChargeCategory_GetTreeGridJson', {
      keyword: '  Thuốc ',
      zt: '1',
      page: '1',
      rows: '20',
      sidx: 'dlmc; DROP',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('ChargeCategory_GetTreeGridJson', 'paged')).toEqual({
      keyword: 'Thuốc',
      zt: '1',
      page: 1,
      rows: 20,
    });
  });

  it('A365 GetTreeGridJson zt lạ/keyword alias lệch/page rác -> 400, không upstream', async () => {
    const badGrid: Record<string, string>[] = [
      { zt: '2' },
      { zt: '%' },
      { zt: 'true' },
      { keyword: 'Thuốc', key: 'Khám' },
      { keyword: 'x'.repeat(201) },
      { page: '0' },
      { page: 'abc' },
      { rows: '501' },
      { rows: '1.5' },
    ];
    for (const params of badGrid) {
      callBaseMock.mockClear();
      const res = await get('ChargeCategory_GetTreeGridJson', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('A366 GetFormJson khóa hợp lệ chuẩn hoá keyValue; thiếu/lệch khóa -> 400', async () => {
    callBaseMock.mockResolvedValue({ dlId: 7 });
    let res = await get('ChargeCategory_GetFormJson', {
      id: ' 7 ',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('ChargeCategory_GetFormJson', 'row')).toEqual({
      keyValue: 7,
    });

    const badForm: Record<string, string>[] = [
      {},
      { keyValue: '' },
      { keyValue: '0' },
      { keyValue: '-3' },
      { keyValue: 'abc' },
      { keyValue: '7', id: '8' },
    ];
    for (const params of badForm) {
      callBaseMock.mockClear();
      res = await get('ChargeCategory_GetFormJson', params);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('A366 GetTreeSelectJson chỉ Code/dlId; treeidFieldName lạ -> 400', async () => {
    let res = await get('ChargeCategory_GetTreeSelectJson', {});
    expect(res.status).toBe(200);
    expect(upstream('ChargeCategory_GetTreeSelectJson', 'rows')).toEqual({});

    callBaseMock.mockClear();
    res = await get('ChargeCategory_GetTreeSelectJson', {
      treeidFieldName: 'dlId',
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('ChargeCategory_GetTreeSelectJson', 'rows')).toEqual({
      treeidFieldName: 'dlId',
    });

    for (const value of ['code', 'dlcode', 'Id', 'ParentId']) {
      callBaseMock.mockClear();
      res = await get('ChargeCategory_GetTreeSelectJson', {
        treeidFieldName: value,
      });
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });

  it('A365 UpdateZt hợp lệ chuẩn hoá dlId/zt; zt lạ/thiếu/lệch khóa -> 400', async () => {
    callBaseMock.mockResolvedValue({ ok: true });
    let res = await post('ChargeCategory_UpdateZt', {
      keyValue: '7',
      zt: 0,
      foo: 'bar',
    });
    expect(res.status).toBe(200);
    expect(upstream('ChargeCategory_UpdateZt', 'ack')).toEqual({
      dlId: 7,
      zt: '0',
    });

    for (const body of [
      { dlId: 7, zt: '2' },
      { dlId: 7, zt: '' },
      { dlId: 7 },
      { zt: '1' },
      { dlId: 0, zt: '1' },
      { dlId: 7, keyValue: 8, zt: '1' },
      { dlId: 'abc', zt: '1' },
    ]) {
      callBaseMock.mockClear();
      res = await post('ChargeCategory_UpdateZt', body);
      expect(res.status).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
    }
  });
});

const GRID_ROW = {
  dlId: 7,
  dlCode: 'DL07',
  dlmc: 'Thuốc',
  OrganizeId: 'org-1',
  mzzybz: '0',
  mzprintreportcode: null,
  mzprintbillcode: null,
  py: 'T',
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
  ParentId: 3,
  reportdlcode: null,
  dllb: 1,
  fjCode: '1001',
  fjmc: 'PhiThuoc',
  sn: null,
  id: '7',
  parentId: '3',
  isLeaf: true,
  expanded: false,
  hasChildren: false,
};

describe('dot-2496 ChargeCategory lưới cây typed', () => {
  it('TreeRow đúng gốc qua; lệch id/parentId/cờ cây bị chặn', () => {
    const schema = basePagedSchemaForAction('ChargeCategory_GetTreeGridJson');
    expect(schema).toBeDefined();
    expect(schema?.safeParse([GRID_ROW]).success).toBe(true);
    expect(schema?.safeParse([]).success).toBe(true);
    const root = {
      ...GRID_ROW,
      ParentId: 0,
      parentId: null,
      isLeaf: false,
      expanded: true,
      hasChildren: true,
    };
    expect(schema?.safeParse([root]).success).toBe(true);
    for (const bad of [
      { ...GRID_ROW, id: '8' },
      { ...GRID_ROW, id: 7 },
      { ...GRID_ROW, parentId: null },
      { ...GRID_ROW, parentId: '4' },
      { ...GRID_ROW, isLeaf: false },
      { ...GRID_ROW, expanded: true },
      { ...GRID_ROW, hasChildren: 'false' },
      { dlId: 7 },
    ]) {
      expect(schema?.safeParse([bad]).success).toBe(false);
    }
  });
});

describe('dot-2496 ChargeCategory trang Next khớp Index gốc', () => {
  it('cột lưới đúng thứ tự gốc, py/ParentId/mã báo cáo hideInTable, zt Hiệu lực', () => {
    const src = readFileSync(
      join(
        process.cwd(),
        'src/app/thanh-toan/phan-loai-phi/page.tsx',
      ),
      'utf8',
    );
    const names = [...src.slice(src.indexOf('fields: [')).matchAll(/\{ name: '([A-Za-z]+)'/g)].map(
      (m) => m[1],
    );
    expect(names.slice(0, 12)).toEqual([
      'dlmc',
      'dlCode',
      'mzzybz',
      'dllb',
      'fjmc',
      'fjCode',
      'mzprintreportcode',
      'mzprintbillcode',
      'reportdlcode',
      'sn',
      'zt',
      'CreatorCode',
    ]);
    for (const field of [
      'py',
      'ParentId',
      'mzprintreportcode',
      'mzprintbillcode',
      'reportdlcode',
      'fjCode',
    ]) {
      const line = src
        .split('\n')
        .join(' ')
        .match(new RegExp(`\\{ name: '${field}'[^}]*\\}`))?.[0];
      expect(line).toContain('hideInTable: true');
    }
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(src).toContain("keywordPlaceholder: 'Tên'");
  });
});
