import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 38 S1 (session/token-cache): cache token EMR đọc toàn văn
 * (emr-record-content) còn là một ô dùng chung không khóa theo
 * đầu vào cấp token — residual vòng 37 đã khóa cache MRQC.API
 * nhưng cache EMR (TTL 100 phút, dài hơn nhiều) chưa được khóa.
 * Đổi SVC_NEXTJS_ACCOUNT/mật khẩu trong env mà cache còn hạn thì
 * getRecordContent vẫn gửi token mint cho credential cũ; đường
 * cache-hit còn không đọc env nên tài khoản đã gỡ/bẩn vẫn dùng
 * token cũ, tài khoản kẹp khoảng trắng gửi nguyên văn cho
 * Auth/GetToken. Đổi EMR_API_URL cũng vậy: ApiClient giữ baseUrl
 * lần đầu nên token cũ còn bị gửi sang host mới (token là
 * credential, không được rò sang host khác). Nay khóa
 * cache/inflight gồm EMR_API_URL + tài khoản đã chuẩn hóa hai
 * đầu (luật normalizedIdentityText vòng 13–14) + dấu vân tay
 * SHA-256 mật khẩu; tài khoản trắng/bẩn giữa chuỗi fail-closed
 * như thiếu cấu hình trước khi chạm cache/upstream, ApiClient
 * dựng lại khi EMR_API_URL đổi.
 */
const upstream = vi.hoisted(() => ({
  tokenCalls: 0,
  accounts: [] as string[],
  contentTokens: [] as string[],
  contentBaseUrls: [] as string[],
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    private readonly baseUrl: string;
    constructor(opts: { baseUrl: string }) {
      this.baseUrl = opts.baseUrl;
    }
    async post(
      path: string,
      body: { Account?: string; Token?: string },
    ): Promise<unknown> {
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (path === '/api/Auth/GetToken') {
        upstream.tokenCalls += 1;
        upstream.accounts.push(body.Account ?? '');
        return { token: `emr-token-${upstream.tokenCalls}` };
      }
      if (path === '/api/Emr/GetRecordContent') {
        upstream.contentTokens.push(body.Token ?? '');
        upstream.contentBaseUrls.push(this.baseUrl);
        return { html: '<p>toàn văn</p>', meta: {} };
      }
      throw new Error(`path không mong đợi: ${path}`);
    }
  },
}));

import { getRecordContent } from '@/lib/emr-record-content';

const QUERY = { blid: 'bl-r38', bllx: '101', zyh: '01000' };
const IDENTITY = { userCode: '000000', rygh: '000000' };
const ORG = 'org-r38';

describe('mrqc-r38-s1 cache token EMR khóa theo tài khoản dịch vụ và host', () => {
  beforeAll(() => {
    vi.stubEnv('EMR_API_URL', 'http://127.0.0.1:5335');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-dich-vu-r38');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('đổi SVC_NEXTJS_ACCOUNT thì xin token mới, không gửi token của tài khoản cũ', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r38-a');
    const before = upstream.tokenCalls;
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);
    expect(upstream.accounts.at(-1)).toBe('svc-r38-a');
    const tokenA = upstream.contentTokens.at(-1);

    // Cùng tài khoản còn hạn: trúng cache, không xin lại thừa.
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);
    expect(upstream.contentTokens.at(-1)).toBe(tokenA);

    // Đổi tài khoản dịch vụ: token cũ thuộc danh tính khác,
    // phải xin lại bằng tài khoản mới dù cache chưa hết hạn.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r38-b');
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 2);
    expect(upstream.accounts.at(-1)).toBe('svc-r38-b');
    expect(upstream.contentTokens.at(-1)).not.toBe(tokenA);
  });

  it('đổi mật khẩu dịch vụ cùng tài khoản thì xin token mới', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r38-c');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-cu-r38');
    const before = upstream.tokenCalls;
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);
    const tokenCu = upstream.contentTokens.at(-1);
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);

    // Xoay mật khẩu (vd credential cũ lộ/bị khóa): token mint
    // bằng mật khẩu cũ không được dùng tiếp từ cache.
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-moi-r38');
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 2);
    expect(upstream.contentTokens.at(-1)).not.toBe(tokenCu);
  });

  it('đổi EMR_API_URL thì xin token mới ở host mới, không gửi token host cũ sang', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r38-d');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-dich-vu-r38');
    vi.stubEnv('EMR_API_URL', 'http://127.0.0.1:5335');
    const before = upstream.tokenCalls;
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);
    expect(upstream.contentBaseUrls.at(-1)).toBe('http://127.0.0.1:5335');
    const tokenHostCu = upstream.contentTokens.at(-1);

    vi.stubEnv('EMR_API_URL', 'http://127.0.0.1:6335');
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 2);
    expect(upstream.contentBaseUrls.at(-1)).toBe('http://127.0.0.1:6335');
    expect(upstream.contentTokens.at(-1)).not.toBe(tokenHostCu);
  });

  it('tài khoản chuẩn hóa hai đầu; trắng/bẩn giữa chuỗi fail-closed, không chạm cache/upstream', async () => {
    vi.stubEnv('EMR_API_URL', 'http://127.0.0.1:5335');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-dich-vu-r38');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '  svc-r38-e  ');
    const before = upstream.tokenCalls;
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);
    // Gửi upstream đúng tài khoản đã chuẩn hóa, không kẹp trắng.
    expect(upstream.accounts.at(-1)).toBe('svc-r38-e');
    const tokenE = upstream.contentTokens.at(-1);

    // Dạng sạch cùng danh tính: trúng cache, không xin lại.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r38-e');
    await getRecordContent(QUERY, IDENTITY, ORG);
    expect(upstream.tokenCalls).toBe(before + 1);
    expect(upstream.contentTokens.at(-1)).toBe(tokenE);

    // Tài khoản bẩn ký tự vô hình giữa chuỗi / toàn khoảng
    // trắng: fail-closed như thiếu cấu hình, không trả token
    // cache cũ và không chạm upstream.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r38\u200be');
    await expect(getRecordContent(QUERY, IDENTITY, ORG)).rejects.toThrow(
      /SVC_NEXTJS_ACCOUNT/,
    );
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '   ');
    await expect(getRecordContent(QUERY, IDENTITY, ORG)).rejects.toThrow(
      /SVC_NEXTJS_ACCOUNT/,
    );
    expect(upstream.tokenCalls).toBe(before + 1);
  });
});
