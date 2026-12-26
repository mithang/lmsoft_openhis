import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2521 review74 A211 Staff/GetFormPicture: BFF/typed đã có
 * (dot-2490) nhưng UI chưa có caller — note trang nhân viên còn
 * ghi "Xem trước chữ ký hiện có chưa hiển thị". Gốc
 * Views/Staff/Form.cshtml: sửa nhân viên (keyValue) sau
 * GetFormJson gọi GET /Staff/GetFormPicture?keyValue=<Id>&
 * orgId=<data.OrganizeId>, có dữ liệu thì gán dzqmImage src
 * (nhãn "Xem trước chữ ký:", alt "Ảnh chữ ký điện tử", cao
 * 40px), rỗng giữ ảnh trống, lỗi lặng. Controller gốc lọc
 * SysStaffSignature StaffId=keyValue + OrganizeId=orgId + zt=1,
 * trả ImagePrefix+ImageData; HOSP.API Staff_GetFormPicture
 * tương đương nhưng Org(r) lấy envelope phiên. Nhân viên cơ sở
 * con (lưới gốc lọc đúng OrganizeId đã chọn ở DDL cơ sở,
 * dot-2412) vì vậy không đọc được ảnh: validator dot-2490 chặn
 * orgId khác cơ sở phiên, envelope không đổi. Nay UI wiring
 * xem trước chỉ-đọc theo nhân viên đã chọn ở panel quan hệ
 * (orgId = cơ sở đã chọn = OrganizeId của dòng lưới) kèm marker
 * scopeOrganizeId khớp orgId để BFF validate cây con rồi mới
 * đổi envelope như Staff_GetGridJson; orgId/scope lệch nhau,
 * scope thiếu orgId, org ngoài cây con đều fail-closed, không
 * đọc lặng cơ sở phiên. Upload dzqmUpload/FileUpLoad A208 vẫn
 * BLOCKED phía API (Staff_FileUpLoad trả Blocked) — chỉ đọc,
 * không nút/input upload giả. callBase/fetch mock: không
 * upstream/DB/login thật, không ghi.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import {
  fetchStaffPicture,
  pictureFromData,
} from '@/app/to-chuc/nhan-vien/staff-picture';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

// dot-2786: PNG 1x1 thật (fixture cũ chỉ signature bị chặn cấu trúc).
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';

function get(params: Record<string, string>): Promise<Response> {
  const { id } = createSession(operator);
  const qs = new URLSearchParams({ action: 'Staff_GetFormPicture', ...params });
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?${qs}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockImplementation(async (action: string) => {
    if (action === 'Organize_GetChildTreeSelectJson') {
      return [
        { id: 'org-top', text: 'Cơ sở gốc', parentId: null },
        { id: 'org-child', text: 'Cơ sở con', parentId: 'org-top' },
      ];
    }
    return { image: PNG };
  });
});

describe('dot-2521 Staff_GetFormPicture scope cơ sở con (A211)', () => {
  it('orgId cơ sở con + scope khớp: validate cây con, envelope đổi sang cơ sở con, upstream chỉ keyValue', async () => {
    const res = await get({
      keyValue: 'staff-1',
      orgId: 'org-child',
      scopeOrganizeId: 'org-child',
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; data?: unknown };
    expect(body).toMatchObject({ ok: true, data: { image: PNG } });
    expect(callBaseMock).toHaveBeenCalledTimes(2);
    const [treeAction, , treeCtx] = callBaseMock.mock.calls[0] as [
      string,
      unknown,
      { organizeId: string },
    ];
    expect(treeAction).toBe('Organize_GetChildTreeSelectJson');
    expect(treeCtx.organizeId).toBe('org-top');
    const [action, payload, ctx, kind] = callBaseMock.mock.calls[1] as [
      string,
      Record<string, unknown>,
      { organizeId: string },
      string,
    ];
    expect(action).toBe('Staff_GetFormPicture');
    expect(payload).toEqual({ keyValue: 'staff-1' });
    expect(ctx.organizeId).toBe('org-child');
    expect(kind).toBe('row');
  });

  it('orgId khớp cơ sở phiên + scope khớp: đọc thẳng, không gọi cây con', async () => {
    const res = await get({
      keyValue: 'staff-1',
      orgId: 'org-top',
      scopeOrganizeId: 'org-top',
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const [, payload, ctx] = callBaseMock.mock.calls[0] as [
      string,
      Record<string, unknown>,
      { organizeId: string },
    ];
    expect(payload).toEqual({ keyValue: 'staff-1' });
    expect(ctx.organizeId).toBe('org-top');
  });

  it('orgId cơ sở khác thiếu scope / scope lệch orgId / scope thiếu orgId -> 400, không upstream', async () => {
    const cases: Array<Record<string, string>> = [
      { keyValue: 'staff-1', orgId: 'org-child' },
      {
        keyValue: 'staff-1',
        orgId: 'org-child',
        scopeOrganizeId: 'org-other',
      },
      { keyValue: 'staff-1', scopeOrganizeId: 'org-child' },
      { keyValue: 'staff-1', orgId: 'org-top', scopeOrganizeId: 'org-child' },
      { keyValue: 'staff-1', orgId: '', scopeOrganizeId: '' },
    ];
    for (const params of cases) {
      callBaseMock.mockClear();
      const res = await get(params);
      expect(res.status, JSON.stringify(params)).toBe(400);
      expect(callBaseMock).not.toHaveBeenCalled();
      const body = (await res.json()) as { error?: string };
      expect(body.error).toContain('chữ ký');
      expect(body.error).not.toContain('org-child');
    }
  });

  it('scope ngoài cây con của cơ sở phiên -> 403, không gọi ảnh', async () => {
    const res = await get({
      keyValue: 'staff-1',
      orgId: 'org-outside',
      scopeOrganizeId: 'org-outside',
    });
    expect(res.status).toBe(403);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(callBaseMock.mock.calls[0]?.[0]).toBe(
      'Organize_GetChildTreeSelectJson',
    );
  });
});

describe('dot-2521 pictureFromData fail-closed (A211)', () => {
  it('ảnh jpg/png base64 thật qua nguyên; null/rỗng = chưa có chữ ký', () => {
    expect(pictureFromData({ image: PNG })).toBe(PNG);
    expect(
      pictureFromData({ image: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==' }),
    ).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==');
    expect(pictureFromData({ image: null })).toBeNull();
    expect(pictureFromData({ image: '' })).toBeNull();
  });

  it('thiếu image / sai kiểu / URL ngoài / svg / trùng casing -> ném, không hiện ảnh giả', () => {
    for (const data of [
      null,
      undefined,
      [],
      {},
      { Image: PNG },
      { image: PNG, Image: null },
      { image: 123 },
      { image: true },
      { image: 'https://example.invalid/sig.png' },
      { image: 'javascript:alert(1)' },
      { image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' },
      { image: 'data:image/png;base64,!!!' },
      { image: ` ${PNG} ` },
    ]) {
      expect(() => pictureFromData(data), JSON.stringify(data)).toThrow();
    }
  });
});

describe('dot-2521 fetchStaffPicture wiring BFF (A211)', () => {
  function mockFetch(body: unknown, ok = true, status = 200) {
    return vi.fn<(input: string, init?: unknown) => Promise<{
      ok: boolean;
      status: number;
      json: () => Promise<unknown>;
    }>>(async () => ({
      ok,
      status,
      json: async () => body,
    }));
  }

  it('gửi keyValue + orgId + scopeOrganizeId khớp cơ sở đã chọn, trả ảnh', async () => {
    const fetchFn = mockFetch({ ok: true, data: { image: PNG } });
    await expect(
      fetchStaffPicture(fetchFn, ' staff-1 ', ' org-child '),
    ).resolves.toBe(PNG);
    const url = new URL(fetchFn.mock.calls[0]?.[0] as string, 'http://x');
    expect(url.pathname).toBe('/api/base');
    expect(url.searchParams.get('action')).toBe('Staff_GetFormPicture');
    expect(url.searchParams.get('keyValue')).toBe('staff-1');
    expect(url.searchParams.get('orgId')).toBe('org-child');
    expect(url.searchParams.get('scopeOrganizeId')).toBe('org-child');
  });

  it('không cơ sở đã chọn (phạm vi phiên): chỉ keyValue như gốc thiếu orgId', async () => {
    const fetchFn = mockFetch({ ok: true, data: { image: null } });
    await expect(fetchStaffPicture(fetchFn, 'staff-1', '')).resolves.toBeNull();
    const url = new URL(fetchFn.mock.calls[0]?.[0] as string, 'http://x');
    expect(url.searchParams.get('orgId')).toBeNull();
    expect(url.searchParams.get('scopeOrganizeId')).toBeNull();
  });

  it('chưa chọn nhân viên -> ném trước khi gọi; envelope lỗi/lệch dạng -> ném tường minh', async () => {
    const fetchFn = mockFetch({ ok: true, data: { image: PNG } });
    await expect(fetchStaffPicture(fetchFn, '  ', 'org-top')).rejects.toThrow(
      'Vui lòng chọn một bản ghi',
    );
    expect(fetchFn).not.toHaveBeenCalled();

    await expect(
      fetchStaffPicture(
        mockFetch({ ok: false, error: 'Ảnh chữ ký chỉ đọc được trong cơ sở của phiên đăng nhập' }, false, 400),
        'staff-1',
        'org-child',
      ),
    ).rejects.toThrow('chữ ký');
    await expect(
      fetchStaffPicture(mockFetch({ ok: true, data: { image: 1 } }), 'staff-1', ''),
    ).rejects.toThrow();
    await expect(
      fetchStaffPicture(mockFetch(null, false, 502), 'staff-1', ''),
    ).rejects.toThrow('502');
  });
});

describe('dot-2521 UI xem trước chữ ký chỉ-đọc (A211)', () => {
  const root = join(process.cwd(), 'src/app/to-chuc/nhan-vien');

  it('panel quan hệ render xem trước theo nhân viên + cơ sở đã chọn', () => {
    const src = readFileSync(join(root, 'StaffRelationsClient.tsx'), 'utf8');
    expect(src).toContain('StaffSignaturePreview');
    expect(src).toContain('organizeId={organizeId}');
  });

  it('component: nhãn/alt gốc, cao 40px, trạng thái rỗng/lỗi tường minh, không upload giả', () => {
    const src = readFileSync(join(root, 'StaffSignaturePreview.tsx'), 'utf8');
    expect(src).toContain('Xem trước chữ ký:');
    expect(src).toContain('Ảnh chữ ký điện tử');
    expect(src).toContain('h-10');
    expect(src).toContain('data-testid="staff-picture-image"');
    expect(src).toContain('chưa có ảnh chữ ký');
    expect(src).toContain('dzqmUpload');
    // dot-2779/2786: có input chọn file preview local, vẫn không POST upload.
    expect(src).toContain('type="file"');
    expect(src).not.toContain("action: 'Staff_FileUpLoad'");
    expect(src).not.toContain('method:');
  });

  it('note trang: bỏ "chưa hiển thị", giữ nói rõ upload dzqmUpload chặn', () => {
    const src = readFileSync(join(root, 'page.tsx'), 'utf8');
    expect(src).toContain('Xem trước chữ ký');
    expect(src).toContain('dzqmUpload');
    expect(src).not.toContain('chưa hiển thị ở biểu mẫu cổng mới');
  });
});
