import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { envelope, svcEnvelope } from '@/lib/baseapi';
import { catalogEnvelope } from '@/lib/catalog';
import { manageEnvelope } from '@/lib/manage-api';
import { resolveSafeNextPath } from '@/lib/safe-next';

/**
 * Vòng 24 slice S5 web-base-web, nền V2.2 fe5f4c6db — rà soát
 * session/security còn lại (safe-next, JWT cache, envelope),
 * không đổi kiến trúc SSO.
 *
 * Quy trình 6 bước: (1) Planning — rà safe-next/identity-sig/
 * user-token/manage-api/envelope đối chiếu vòng 18-20 + dot-3385;
 * (2) Review — tự duyệt phạm vi chỉ các lib trên + file test này;
 * (3) Development — test đỏ trước, sửa tối thiểu fail-closed;
 * (4) Testing — targeted vitest + tsc, AuthCenter giả lập, không
 * đăng nhập thật, không POST thật; (5) Review — đọc lại diff,
 * tiếng Việt có dấu; (6) Publishing — chỉ commit branch slice,
 * không merge/push (parent tích hợp).
 *
 * Lỗ hổng tìm thấy ở bước rà soát:
 * - stripEnvelopeKeys (baseapi/catalog/manage, dot-3385) chỉ bỏ
 *   khóa dự trữ ở cấp ngoài cùng của Data: khóa identitySig/
 *   Token/OrganizeId/AppId/Timestamp lồng trong object/mảng con
 *   (queryParams, entity, mảng dòng) và khóa `__proto__` vẫn đi
 *   nguyên văn lên upstream, trong khi đường HOSP.API
 *   (base-bff/identity-sig) đã cắt mọi cấp lồng từ vòng 19.
 * - App-token WebAPI.Manage (manage-api getAppToken) chưa được
 *   siết như JWT người dùng/dịch vụ vòng 20: schema chỉ min(1)
 *   nên token trắng/chứa khoảng trắng vẫn vào đệm và header
 *   Authorization; các lần xin song song cũng không gộp thành
 *   một yêu cầu AuthCenter như user-token/service-token.
 * - Khóa đệm JWT người dùng chưa gồm userName dù thân
 *   GetUserToken ràng UserName: hai phiên cùng mã/cơ sở nhưng
 *   tên hiển thị khác nhau dùng chung JWT mint cho tên đầu tiên.
 * - safe-next tuyên bố khoảng trắng -> `/` nhưng tập kiểm tra
 *   chỉ gồm ASCII/C1: khoảng trắng Unicode (NBSP, U+2000..U+200A,
 *   U+2028/U+2029, U+3000, BOM) trong đích thô lẫn dạng giải mã
 *   phần trăm vẫn lọt vào Location/router.
 */
const { mockPost } = vi.hoisted(() => ({ mockPost: vi.fn() }));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    // Giả lập đúng hợp đồng ApiClient thật: parse response bằng
    // schema caller truyền vào, sai schema thì ném lỗi.
    post = async (
      path: string,
      body: unknown,
      schema: { parse: (v: unknown) => unknown },
    ) => schema.parse(await mockPost(path, body, schema));
  },
}));

const TOKEN_EXP = Math.floor(Date.now() / 1000) + 3600;
function tokenFor(marker: string): string {
  const enc = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString('base64url');
  return `${enc({ alg: 'none' })}.${enc({ exp: TOKEN_EXP, sub: marker })}.chu-ky`;
}

beforeEach(() => {
  mockPost.mockReset();
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('MANAGE_API_URL', 'http://127.0.0.1:8016');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const NESTED_EVIL = {
  keyword: 'x',
  queryParams: {
    keyword: 'y',
    identitySig: 'sig-gia',
    OrganizeId: 'org-khac',
    nested: [{ Token: 'token-gia', code: 'A1' }, { appid: 'App.Gia' }],
  },
  entity: { Timestamp: '2000-01-01', name: 'Tên thật' },
};

describe('vòng 24 S5 envelope — khóa dự trữ lồng/mảng không lọt upstream', () => {
  it('catalogEnvelope cắt khóa dự trữ mọi cấp lồng, giữ field hợp lệ', () => {
    const env = catalogEnvelope('org-that', structuredClone(NESTED_EVIL));
    expect(env['Data']).toEqual({
      keyword: 'x',
      queryParams: {
        keyword: 'y',
        nested: [{ code: 'A1' }, {}],
      },
      entity: { name: 'Tên thật' },
    });
    expect(JSON.stringify(env)).not.toContain('sig-gia');
    expect(JSON.stringify(env)).not.toContain('org-khac');
  });

  it('manageEnvelope cắt khóa dự trữ trong queryParams và mảng Data', () => {
    const env = manageEnvelope(structuredClone(NESTED_EVIL), 'org-manage');
    expect(JSON.stringify(env.Data)).not.toContain('token-gia');
    expect(JSON.stringify(env.Data)).not.toContain('App.Gia');
    const arr = manageEnvelope(
      [{ identityNonce: 'nonce-gia', code: 'B1' }, 'chuỗi-thật'],
      'org-manage',
    );
    expect(arr.Data).toEqual([{ code: 'B1' }, 'chuỗi-thật']);
  });

  it('envelope/svcEnvelope cắt khóa dự trữ lồng và __proto__', () => {
    const payload = JSON.parse(
      '{"Username":"000000","__proto__":{"isAdministrator":true},' +
        '"queryParams":{"TOKEN":"token-gia","keyword":"z"}}',
    ) as Record<string, unknown>;
    const env = envelope(payload);
    expect(env.Data).toEqual({
      Username: '000000',
      queryParams: { keyword: 'z' },
    });
    expect(JSON.stringify(env)).not.toContain('__proto__');
    expect(
      (env.Data as Record<string, unknown>)['isAdministrator'],
    ).toBeUndefined();

    const svc = svcEnvelope(structuredClone(NESTED_EVIL), {
      topOrganizeId: 'org-svc',
    });
    expect(JSON.stringify(svc.Data)).not.toContain('sig-gia');
    expect(svc.OrganizeId).toBe('org-svc');
  });

  it('Data lồng quá sâu cắt rỗng fail-closed, cấu trúc vòng không treo', () => {
    let deep: Record<string, unknown> = { identitySig: 'sig-gia' };
    for (let i = 0; i < 200; i += 1) deep = { child: deep };
    const env = catalogEnvelope('org-that', deep);
    expect(JSON.stringify(env)).not.toContain('sig-gia');

    const cyclic: Record<string, unknown> = { keyword: 'x' };
    cyclic['self'] = cyclic;
    const cyc = manageEnvelope(cyclic, 'org-manage');
    const data = cyc.Data as Record<string, unknown>;
    expect(data['keyword']).toBe('x');
    expect(data['self']).toBe(data);
  });
});

describe('vòng 24 S5 JWT cache — userName ràng khóa đệm', () => {
  it('cùng mã/cơ sở khác tên hiển thị không dùng chung JWT', async () => {
    mockPost.mockImplementation(
      async (_path: string, body: { Data: { UserName: string } }) => ({
        Token: tokenFor(body.Data.UserName),
      }),
    );
    vi.resetModules();
    const { getUserToken } = await import('@/lib/user-token');
    const base = { userId: 'u1', userCode: '000001', topOrganizeId: 'org-1' };
    const a = await getUserToken({ ...base, userName: 'Nguyễn Văn A' });
    const b = await getUserToken({ ...base, userName: 'Trần Văn B' });
    expect(b).not.toBe(a);
    expect(mockPost).toHaveBeenCalledTimes(2);
    // Lặp lại đúng danh tính + tên thì dùng đệm, không xin lại.
    expect(await getUserToken({ ...base, userName: 'Nguyễn Văn A' })).toBe(a);
    expect(mockPost).toHaveBeenCalledTimes(2);
    // Tên trắng lùi về mã người dùng như cũ: hai cách khai cùng
    // một UserName hiệu lực thì dùng chung một ô đệm.
    const c = await getUserToken({ ...base, userName: '  ' });
    expect(await getUserToken({ ...base, userName: '000001' })).toBe(c);
    expect(mockPost).toHaveBeenCalledTimes(3);
  });
});

describe('vòng 24 S5 app-token Manage — schema và gộp xin song song', () => {
  it('token trắng/chứa khoảng trắng bị schema từ chối, không vào đệm', async () => {
    mockPost.mockResolvedValueOnce({ Token: '   ' });
    vi.resetModules();
    const { getAppToken } = await import('@/lib/manage-api');
    await expect(getAppToken()).rejects.toThrow();
    mockPost.mockResolvedValueOnce({ Token: 'token co khoang trang' });
    await expect(getAppToken()).rejects.toThrow();
    // Token hợp lệ sau đó vẫn xin được (lỗi trước không đệm rác).
    mockPost.mockResolvedValueOnce({ Token: tokenFor('manage') });
    await expect(getAppToken()).resolves.toBe(tokenFor('manage'));
    expect(mockPost).toHaveBeenCalledTimes(3);
  });

  it('xin app-token song song gộp thành một yêu cầu AuthCenter', async () => {
    let release: (v: { Token: string }) => void = () => {};
    mockPost.mockImplementation(
      () =>
        new Promise<{ Token: string }>((resolve) => {
          release = resolve;
        }),
    );
    vi.resetModules();
    const { getAppToken } = await import('@/lib/manage-api');
    const p1 = getAppToken();
    const p2 = getAppToken();
    release({ Token: tokenFor('manage-song-song') });
    await expect(p1).resolves.toBe(tokenFor('manage-song-song'));
    await expect(p2).resolves.toBe(tokenFor('manage-song-song'));
    expect(mockPost).toHaveBeenCalledTimes(1);
    // Đã đệm theo exp: gọi tiếp không xin lại.
    await expect(getAppToken()).resolves.toBe(tokenFor('manage-song-song'));
    expect(mockPost).toHaveBeenCalledTimes(1);
  });
});

describe('vòng 24 S5 safe-next — khoảng trắng Unicode', () => {
  it('khoảng trắng Unicode thô và dạng mã hóa đều về trang chủ', () => {
    for (const next of [
      '/co-so\u00a0',
      '/\u2003/co-so',
      '/co-so\u2028',
      '/co-so\u2029',
      '/co-so\u3000',
      '/co-so\ufeff',
      '/co-so%C2%A0',
      '/co-so%E2%80%83',
      '/co-so?tu-khoa=\u00a0',
    ]) {
      expect(resolveSafeNextPath(next)).toBe('/');
    }
  });

  it('đích hợp lệ có dấu tiếng Việt và query mã hóa vẫn giữ nguyên', () => {
    expect(resolveSafeNextPath('/co-so?tu-khoa=bệnh-viện')).toBe(
      '/co-so?tu-khoa=bệnh-viện',
    );
    expect(resolveSafeNextPath('/du-lieu-co-ban?trang=2')).toBe(
      '/du-lieu-co-ban?trang=2',
    );
  });
});
