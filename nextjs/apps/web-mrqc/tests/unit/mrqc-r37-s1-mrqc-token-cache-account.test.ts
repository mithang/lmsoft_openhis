import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 37 S1 (session/token-cache): cache token MRQC.API còn là
 * một ô dùng chung không khóa theo tài khoản dịch vụ — residual
 * của vòng 10 (getServiceToken đã khóa cache theo tài khoản/tổ
 * chức, đổi SVC_NEXTJS_ACCOUNT thoát cache cũ) và vòng 30 (token
 * MRQC hết trượt hạn + gộp inflight nhưng chưa khóa ô cache).
 * Đổi tài khoản/mật khẩu dịch vụ trong env mà cache còn hạn thì
 * getMrqcToken vẫn trả GUID token mint cho credential cũ tới
 * ~19 phút, đường cache-hit còn không đọc env nên tài khoản bị
 * gỡ/bẩn vẫn dùng token cũ; tài khoản kẹp khoảng trắng cũng gửi
 * nguyên văn cho Auth/GetToken trong khi getServiceToken cùng
 * env đó chuẩn hóa hai đầu. Nay khóa cache/inflight là đúng đầu
 * vào cấp token (tài khoản đã chuẩn hóa như vòng 13–14 + dấu
 * vân tay mật khẩu), tài khoản trắng/bẩn giữa chuỗi fail-closed
 * như thiếu cấu hình trước khi chạm cache/upstream.
 */
const upstream = vi.hoisted(() => ({
  calls: 0,
  accounts: [] as string[],
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: { Account?: string },
    ): Promise<unknown> {
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (path !== '/api/Auth/GetToken') {
        throw new Error(`path không mong đợi: ${path}`);
      }
      upstream.calls += 1;
      upstream.accounts.push(body.Account ?? '');
      return { token: `mrqc-token-${upstream.calls}` };
    }
  },
}));

import { getMrqcToken } from '@/lib/mrqc-api';

describe('mrqc-r37-s1 cache token MRQC khóa theo tài khoản dịch vụ', () => {
  beforeAll(() => {
    vi.stubEnv('MRQC_API_URL', 'http://127.0.0.1:5320');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-dich-vu-r37');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('đổi SVC_NEXTJS_ACCOUNT thì xin token mới, không trả token của tài khoản cũ', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r37-a');
    const before = upstream.calls;
    const a = await getMrqcToken();
    expect(upstream.calls).toBe(before + 1);
    expect(upstream.accounts.at(-1)).toBe('svc-r37-a');

    // Cùng tài khoản còn hạn: trúng cache, không xin lại thừa.
    expect(await getMrqcToken()).toBe(a);
    expect(upstream.calls).toBe(before + 1);

    // Đổi tài khoản dịch vụ: token cũ thuộc danh tính khác,
    // phải xin lại bằng tài khoản mới dù cache chưa hết hạn.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r37-b');
    const b = await getMrqcToken();
    expect(b).not.toBe(a);
    expect(upstream.calls).toBe(before + 2);
    expect(upstream.accounts.at(-1)).toBe('svc-r37-b');
  });

  it('đổi mật khẩu dịch vụ cùng tài khoản thì xin token mới', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r37-c');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-cu-r37');
    const before = upstream.calls;
    const a = await getMrqcToken();
    expect(upstream.calls).toBe(before + 1);
    expect(await getMrqcToken()).toBe(a);
    expect(upstream.calls).toBe(before + 1);

    // Xoay mật khẩu (vd credential cũ lộ/bị khóa): token mint
    // bằng mật khẩu cũ không được dùng tiếp từ cache.
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-moi-r37');
    const b = await getMrqcToken();
    expect(b).not.toBe(a);
    expect(upstream.calls).toBe(before + 2);
  });

  it('tài khoản chuẩn hóa hai đầu như getServiceToken; trắng/bẩn giữa chuỗi fail-closed', async () => {
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-dich-vu-r37');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '  svc-r37-d  ');
    const before = upstream.calls;
    const a = await getMrqcToken();
    expect(upstream.calls).toBe(before + 1);
    // Gửi upstream đúng tài khoản đã chuẩn hóa, không kẹp trắng.
    expect(upstream.accounts.at(-1)).toBe('svc-r37-d');

    // Dạng sạch cùng danh tính: trúng cache, không xin lại.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r37-d');
    expect(await getMrqcToken()).toBe(a);
    expect(upstream.calls).toBe(before + 1);

    // Tài khoản bẩn ký tự vô hình giữa chuỗi / toàn khoảng
    // trắng: fail-closed như thiếu cấu hình, không trả token
    // cache cũ và không chạm upstream.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r37\u200bd');
    await expect(getMrqcToken()).rejects.toThrow(/SVC_NEXTJS_ACCOUNT/);
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '   ');
    await expect(getMrqcToken()).rejects.toThrow(/SVC_NEXTJS_ACCOUNT/);
    expect(upstream.calls).toBe(before + 1);
  });
});
