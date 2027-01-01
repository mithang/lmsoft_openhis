import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 30 S1 (session/auth/BFF): tuổi cache token dịch vụ của
 * MRQC.API và app-token WebAPI.Manage còn hai lỗ so với đường
 * user-token (gộp inflight dot-185, trần tuổi cache vòng 22).
 *
 * (1) getMrqcToken trúng cache là tự đẩy expiresAtMs thêm
 * 20 phút mà không chạm upstream: cổng dùng liên tục thì token
 * dịch vụ không bao giờ xin lại — token đã bị thu hồi/đá phiên
 * hay tài khoản dịch vụ đã khóa/đổi mật khẩu vẫn bị dùng mãi,
 * mọi gọi QC hỏng vĩnh viễn tới khi cổng rảnh gần 19 phút.
 * Nay hạn cache tính từ lúc mint, không trượt theo lần trúng.
 * (2) getAppToken nhận exp xa bất thường vào thẳng hạn cache
 * (residual vòng 22 chỉ kẹp đường user/dịch vụ ở user-token):
 * app-token exp năm xa nằm cache gần như vĩnh viễn. Nay kẹp
 * cùng trần 1 giờ TOKEN_CACHE_MAX_TTL_MS.
 * (3) Cả hai đường thiếu gộp inflight: các gọi song song lúc
 * cache nguội cùng POST xin token (MRQC còn gửi MD5 mật khẩu
 * tài khoản dịch vụ mỗi lần), token xin sau có thể đá token
 * xin trước ở phía vendor. Nay một lần xin dùng chung.
 */
const upstream = vi.hoisted(() => ({
  mrqcCalls: 0,
  appCalls: 0,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(path: string): Promise<unknown> {
      // Trễ nhỏ để các gọi song song thật sự chồng nhau.
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (path === '/api/Auth/GetAppToken') {
        upstream.appCalls += 1;
        // exp xa bất thường +10 năm như ca vòng 22.
        const exp = Math.floor(Date.now() / 1000) + 10 * 365 * 24 * 3600;
        const payload = Buffer.from(
          JSON.stringify({ exp, seq: upstream.appCalls }),
        ).toString('base64url');
        return { Token: `header.${payload}.sig` };
      }
      upstream.mrqcCalls += 1;
      return { token: `mrqc-token-${upstream.mrqcCalls}` };
    }
  },
}));

import { getAppToken } from '@/lib/manage-api';
import { getMrqcToken } from '@/lib/mrqc-api';

describe('mrqc-r30-s1 tuổi cache + gộp inflight token dịch vụ/app-token', () => {
  beforeAll(() => {
    vi.stubEnv('MRQC_API_URL', 'http://127.0.0.1:5320');
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r30');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-dich-vu-r30');
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('token MRQC: hạn cache không trượt theo lần trúng, gọi song song gộp một lần xin', async () => {
    const before = upstream.mrqcCalls;
    const mintNow = Date.now();
    const a = await getMrqcToken();
    expect(upstream.mrqcCalls).toBe(before + 1);

    // Phút 10: còn trong hạn 20 phút từ lúc mint -> trúng cache.
    vi.spyOn(Date, 'now').mockReturnValue(mintNow + 10 * 60 * 1000);
    expect(await getMrqcToken()).toBe(a);
    expect(upstream.mrqcCalls).toBe(before + 1);

    // Phút 20 từ lúc mint (qua ngưỡng xin lại trước 60 giây):
    // phải xin lại dù phút 10 vừa trúng cache — hạn không được
    // trượt thành phút 30 như trước.
    vi.spyOn(Date, 'now').mockReturnValue(mintNow + 20 * 60 * 1000);
    const renewed = await getMrqcToken();
    expect(renewed).not.toBe(a);
    expect(upstream.mrqcCalls).toBe(before + 2);

    // Cache nguội hẳn (phút 41): ba gọi song song chỉ một lần
    // xin upstream, cả ba nhận cùng một token.
    vi.spyOn(Date, 'now').mockReturnValue(mintNow + 41 * 60 * 1000);
    const [x, y, z] = await Promise.all([
      getMrqcToken(),
      getMrqcToken(),
      getMrqcToken(),
    ]);
    expect(y).toBe(x);
    expect(z).toBe(x);
    expect(upstream.mrqcCalls).toBe(before + 3);
  });

  it('app-token Manage: exp xa bị kẹp trần 1 giờ, gọi song song gộp một lần xin', async () => {
    const before = upstream.appCalls;
    const mintNow = Date.now();
    const a = await getAppToken();
    expect(upstream.appCalls).toBe(before + 1);

    // Trong trần vẫn trúng cache, không xin lại thừa.
    expect(await getAppToken()).toBe(a);
    expect(upstream.appCalls).toBe(before + 1);

    // Qua trần 1 giờ phải xin lại dù exp gốc còn xa 10 năm.
    vi.spyOn(Date, 'now').mockReturnValue(mintNow + 61 * 60 * 1000);
    const renewed = await getAppToken();
    expect(renewed).not.toBe(a);
    expect(upstream.appCalls).toBe(before + 2);

    // Cache nguội hẳn (phút 122): ba gọi song song chỉ một
    // lần xin upstream, cả ba nhận cùng một token.
    vi.spyOn(Date, 'now').mockReturnValue(mintNow + 122 * 60 * 1000);
    const [x, y, z] = await Promise.all([
      getAppToken(),
      getAppToken(),
      getAppToken(),
    ]);
    expect(y).toBe(x);
    expect(z).toBe(x);
    expect(upstream.appCalls).toBe(before + 3);
  });
});
