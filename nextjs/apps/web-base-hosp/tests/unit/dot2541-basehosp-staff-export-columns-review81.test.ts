import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2541 review vòng 81 slice 2 (X-13 Staff ExcelExportChooseColumns):
 * gốc Views/Staff/Index.cshtml Export() KHÔNG gửi cols trên URL mà ghi
 * cookie ExportExcelCols = JSON.stringify(exportCols) path "/" rồi
 * window.open OutpatientExport?keyword&isContainFilter&colStanWidth=70;
 * StaffController.OutpatientExport: cols rỗng/trắng mới đọc cookie,
 * UrlDecode + RemoveCookie ngay (kể cả khi xuất lỗi), cols có giá trị
 * thì cookie bị bỏ qua nguyên trạng; thứ tự cột = thứ tự colModel
 * (jsonWhere trên exportCols), không theo thứ tự tick. Next dot-2482
 * đã đúng 16 cột + validator body nhưng transport cookie gốc chưa
 * tương đương tường minh (X-13 PARTIAL): UI gửi cols trong body, BFF
 * không đọc/xóa cookie, thứ tự cột theo body tùy ý. Slice này: UI ghi
 * cookie như gốc + BFF tiêu thụ cookie fail-closed (decode/parse/
 * canonical 16 cột, trùng cookie mơ hồ chặn, quá dài chặn), xóa cookie
 * đúng một lần khi đã tiêu thụ, chuẩn hóa thứ tự cột canonical.
 * callBase mock: 0 upstream/DB thật, không login thật, không ghi DB.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { STAFF_EXPORT_COOKIE_NAME } from '@/lib/staff-export';

const COL_GH = { Heading: 'Mã nhân viên', Name: 'gh', Width: 80 };
const COL_NAME = { Heading: 'Họ tên', Name: 'Name', Width: 60 };
const COL_ZT = { Heading: 'Hiệu lực', Name: 'zt', Width: 60 };

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(
  body: Record<string, unknown>,
  exportCookie?: string,
): Promise<Response> {
  const { id } = createSession(operator);
  const cookie = exportCookie
    ? `${SESSION_COOKIE}=${id}; ${exportCookie}`
    : `${SESSION_COOKIE}=${id}`;
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'Staff_OutpatientExport', ...body }),
      headers: { cookie },
    }),
  );
}

function cookieOf(cols: unknown): string {
  return `ExportExcelCols=${encodeURIComponent(JSON.stringify(cols))}`;
}

function setCookies(res: Response): string[] {
  const h = res.headers as Headers & { getSetCookie?: () => string[] };
  return h.getSetCookie ? h.getSetCookie() : [res.headers.get('set-cookie') ?? ''];
}

function clearsExportCookie(res: Response): boolean {
  return setCookies(res).some(
    (c) =>
      c.startsWith('ExportExcelCols=;') &&
      /Path=\//i.test(c) &&
      /Max-Age=0/i.test(c),
  );
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({
    fileName: '20261225081800Nhân viên.xls',
    contentType: 'application/x-xls',
    contentBase64: 'UEsDBA==',
  });
});

describe('dot2541 X-13 UI ghi cookie ExportExcelCols như Export() gốc', () => {
  it('UI: ghi cookie path=/ encode JSON, không gửi cols trong body, đếm cột đã chọn', () => {
    const src = readFileSync(
      new URL('../../src/components/BaseDot160Tools.tsx', import.meta.url),
      'utf8',
    );
    expect(STAFF_EXPORT_COOKIE_NAME).toBe('ExportExcelCols');
    expect(src).toContain('STAFF_EXPORT_COOKIE_NAME');
    expect(src).toContain('encodeURIComponent(JSON.stringify(cols))');
    expect(src).toContain('path=/; SameSite=Lax');
    const exportFn = src.slice(src.indexOf('async function exportExcel'));
    expect(exportFn).not.toContain('cols,');
    expect(src).toContain('Đã chọn {chosen.length}/{STAFF_EXPORT_COLS.length} cột');
  });
});

describe('dot2541 X-13 BFF tiêu thụ cookie ExportExcelCols fail-closed', () => {
  it('chỉ cookie (không cols body) -> upstream đúng cột, thứ tự canonical, xóa cookie', async () => {
    const res = await post(
      { keyword: ' 000000 ', colStanWidth: 70, isContainFilter: true },
      cookieOf([COL_ZT, COL_GH]),
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.cols).toEqual([COL_GH, COL_ZT]);
    expect(payload.keyword).toBe('000000');
    expect(clearsExportCookie(res)).toBe(true);
  });

  it('cols body trắng/rỗng -> đọc cookie như IsNullOrWhiteSpace gốc', async () => {
    for (const cols of ['', '   ']) {
      const res = await post({ cols, colStanWidth: 70 }, cookieOf([COL_NAME]));
      expect(res.status).toBe(200);
      expect(clearsExportCookie(res)).toBe(true);
    }
    expect(callBaseMock).toHaveBeenCalledTimes(2);
  });

  it('cookie hỏng/lạ/trùng cột/rỗng/quá dài -> 400, không upstream, vẫn xóa cookie', async () => {
    for (const cookie of [
      'ExportExcelCols=%7Bkhong-phai-json',
      cookieOf([{ Heading: 'X', Name: 'khongCo', Width: 80 }]),
      cookieOf([COL_GH, COL_GH]),
      cookieOf([]),
      cookieOf('gh'),
      `ExportExcelCols=${'x'.repeat(9000)}`,
    ]) {
      const res = await post({ colStanWidth: 70 }, cookie);
      expect(res.status, cookie.slice(0, 60)).toBe(400);
      expect(clearsExportCookie(res), cookie.slice(0, 60)).toBe(true);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('trùng tên cookie ExportExcelCols mơ hồ -> 400, không upstream, xóa cookie', async () => {
    const res = await post(
      { colStanWidth: 70 },
      `${cookieOf([COL_GH])}; ${cookieOf([COL_NAME])}`,
    );
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(clearsExportCookie(res)).toBe(true);
  });

  it('không cols, không cookie -> 400 Vui lòng chọn cột xuất, không xóa cookie lạ', async () => {
    const res = await post({ colStanWidth: 70 });
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(clearsExportCookie(res)).toBe(false);
  });

  it('cols body có giá trị -> bỏ qua cookie độc, không xóa cookie (precedence gốc)', async () => {
    const res = await post(
      { cols: [COL_NAME], colStanWidth: 70 },
      'ExportExcelCols=%7Bdoc',
    );
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(clearsExportCookie(res)).toBe(false);
  });

  it('cols chuỗi JSON như tham số gốc -> parse + canonical; chuỗi rác -> 400', async () => {
    const ok = await post({
      cols: JSON.stringify([COL_ZT, COL_GH, COL_NAME]),
      colStanWidth: 70,
    });
    expect(ok.status).toBe(200);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.cols).toEqual([COL_GH, COL_NAME, COL_ZT]);

    const bad = await post({ cols: '[{khong-json', colStanWidth: 70 });
    expect(bad.status).toBe(400);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
  });

  it('cols body đảo thứ tự -> upstream thứ tự colModel canonical', async () => {
    const res = await post({ cols: [COL_ZT, COL_NAME], colStanWidth: 70 });
    expect(res.status).toBe(200);
    const payload = callBaseMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.cols).toEqual([COL_NAME, COL_ZT]);
  });

  it('upstream lỗi sau khi tiêu thụ cookie -> 502 và cookie vẫn bị xóa như RemoveCookie gốc', async () => {
    callBaseMock.mockRejectedValueOnce(new Error('HOSP.API down'));
    const res = await post({ colStanWidth: 70 }, cookieOf([COL_GH]));
    expect(res.status).toBe(502);
    expect(clearsExportCookie(res)).toBe(true);
  });
});
