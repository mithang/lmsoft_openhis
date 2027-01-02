import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 77 S1 (residual vòng 73): cửa đăng nhập trực tiếp đã
 * chuẩn hóa kết quả CheckPwd trước khi nạp phiên (vòng 73)
 * nhưng tên đăng nhập ĐẦU VÀO còn thô — BodySchema chỉ
 * trim khoảng trắng thường nên tên dán từ văn bản/tin nhắn
 * kèm ký tự vô hình hai đầu (ZWSP, bidi override) hay bẩn
 * giữa chuỗi đi thẳng vào CheckPwd thành tài khoản
 * lookalike không khớp tài khoản thật. Hệ quả không chỉ là
 * đăng nhập hỏng: mỗi lần gửi như vậy tính là một lần đăng
 * nhập sai phía máy chủ, dán lại vài lần là khóa tài khoản
 * thật dù mật khẩu đúng; tên toàn ký tự vô hình cũng qua
 * được min(1) của schema và chạm upstream.
 * Nay tên đăng nhập chuẩn hóa bằng đúng luật danh tính dùng
 * chung normalizedIdentityText (vòng 13–14) TRƯỚC CheckPwd:
 * đệm vô hình/khoảng trắng hai đầu bị bỏ, bẩn giữa chuỗi
 * hoặc trắng toàn bộ -> 400 fail-closed không chạm
 * upstream (không tính lần đăng nhập, không strip giữa
 * chuỗi gộp lookalike thành tài khoản thật). Mật khẩu giữ
 * nguyên văn tuyệt đối, khoảng trắng giữa tên và dấu tiếng
 * Việt dạng kết hợp giữ nguyên. Mock CheckPwd, không gọi
 * upstream thật.
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
}));

import { checkPwd } from '@/lib/baseapi';
import { POST as loginPOST } from '@/app/api/auth/login/route';

function loginReq(username: string, password = 'mat-khau') {
  return new NextRequest('http://127.0.0.1:3020/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
}

describe('mrqc r77 s1 — tên đăng nhập chuẩn hóa trước CheckPwd', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r77',
      account: 'acc-r77',
      topOrganizeId: 'org-r77',
    } as never);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('đệm ký tự vô hình hai đầu bị bỏ trước CheckPwd, đăng nhập thành công', async () => {
    const res = await loginPOST(loginReq('\u202a\u200bacc-r77\u200b\u202c'));
    expect(res.status).toBe(200);
    expect(checkPwd).toHaveBeenCalledTimes(1);
    expect(checkPwd).toHaveBeenCalledWith('acc-r77', 'mat-khau');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('tên bẩn ký tự vô hình giữa chuỗi: 400 fail-closed, không chạm CheckPwd, không cookie', async () => {
    const res = await loginPOST(loginReq('acc\u200b-r77'));
    expect(res.status).toBe(400);
    expect(checkPwd).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(res.headers.get('cache-control')).toBe('no-store');
    await expect(res.json()).resolves.toMatchObject({ ok: false });
  });

  it('tên toàn ký tự vô hình qua được min(1) cũ: 400, không chạm CheckPwd', async () => {
    const res = await loginPOST(loginReq('\u200b\u200c'));
    expect(res.status).toBe(400);
    expect(checkPwd).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('tên sạch, khoảng trắng giữa tên, dấu kết hợp và mật khẩu giữ nguyên văn', async () => {
    const password = ' mat khau\u200b ';
    const res = await loginPOST(loginReq('acc r77', password));
    expect(res.status).toBe(200);
    expect(checkPwd).toHaveBeenCalledWith('acc r77', password);

    vi.clearAllMocks();
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r77',
      account: 'acc-r77',
      topOrganizeId: 'org-r77',
    } as never);
    const combining = 'ba\u0301c-si\u0303-r77';
    const res2 = await loginPOST(loginReq(combining));
    expect(res2.status).toBe(200);
    expect(checkPwd).toHaveBeenCalledWith(combining, 'mat-khau');
  });
});
