import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * dot-1292 (fix-forward dot-1290/dot-459) — guard POST /api/cau-hinh phải
 * dùng hasEmrIdentityCode như dispatch emr-bff, không đòi riêng userCode:
 * backend SysConfigSubmit (dot-471) suy modifierCode từ userCode non-blank,
 * trống thì fallback rygh, cả hai trống/whitespace mới fail
 * EMR_IDENTITY_REQUIRED. Phiên chỉ có rygh phải ghi được; thiếu cả hai bị
 * chặn 401 trước backend; GET đọc không bị guard ghi.
 */

const mockSubmitSysConfig = vi.hoisted(() => vi.fn());
const mockGetSysConfigList = vi.hoisted(() => vi.fn());
vi.mock('@/lib/emr-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/emr-api')>();
  return {
    ...mod,
    submitSysConfig: mockSubmitSysConfig,
    getSysConfigList: mockGetSysConfigList,
  };
});

import { GET, POST } from '@/app/api/cau-hinh/route';

function authedRequest(
  operator: Parameters<typeof createSession>[0],
  init?: RequestInit,
): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3535/api/cau-hinh', {
    ...init,
    // RequestInit.signal cho phép null, NextRequest chỉ nhận AbortSignal|undefined.
    signal: init?.signal ?? undefined,
    headers: { cookie: `${SESSION_COOKIE}=${id}`, 'content-type': 'application/json' },
  });
}

function postRequest(operator: Parameters<typeof createSession>[0]): NextRequest {
  return authedRequest(operator, {
    method: 'POST',
    body: JSON.stringify({ code: 'TestCode', value: '1' }),
  });
}

describe('dot-1292 — POST /api/cau-hinh fallback rygh', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSubmitSysConfig.mockResolvedValue({ result: true });
    mockGetSysConfigList.mockResolvedValue([]);
  });

  it('userCode trống/whitespace nhưng có rygh → qua guard, gọi submitSysConfig', async () => {
    const res = await POST(postRequest({ userId: 'u-1', userCode: '   ', rygh: ' 000000 ' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      data: { result: true },
      message: 'Đã cập nhật cấu hình hệ thống',
    });
    expect(mockSubmitSysConfig).toHaveBeenCalledTimes(1);
    const [code, value, ctx] = mockSubmitSysConfig.mock.calls[0];
    expect(code).toBe('TestCode');
    expect(value).toBe('1');
    expect(ctx.identity).toMatchObject({ userCode: '', rygh: '000000' });
  });

  it('thiếu cả userCode lẫn rygh (whitespace) → 401, không gọi backend', async () => {
    const res = await POST(postRequest({ userId: 'u-2', userCode: '   ', rygh: ' \t ' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      ok: false,
      error: 'Phiên đăng nhập thiếu mã người dùng (CreatorCode), vui lòng đăng nhập lại',
    });
    expect(mockSubmitSysConfig).not.toHaveBeenCalled();
  });

  it('chỉ có userCode, rygh trống → vẫn qua guard (không hồi quy)', async () => {
    const res = await POST(postRequest({ userId: 'u-3', userCode: '000000', rygh: '' }));
    expect(res.status).toBe(200);
    expect(mockSubmitSysConfig).toHaveBeenCalledTimes(1);
    expect(mockSubmitSysConfig.mock.calls[0][2].identity).toMatchObject({
      userCode: '000000',
      rygh: '',
    });
  });

  it('GET đọc cùng phiên thiếu cả hai mã vẫn qua, không bị guard ghi', async () => {
    const res = await GET(authedRequest({ userId: 'u-4', userCode: '', rygh: '' }));
    expect(res.status).toBe(200);
    expect(mockGetSysConfigList).toHaveBeenCalledTimes(1);
    expect(mockSubmitSysConfig).not.toHaveBeenCalled();
  });
});
