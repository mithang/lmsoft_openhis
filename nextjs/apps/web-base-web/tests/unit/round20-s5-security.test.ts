import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BaseAckSchema,
  BaseRowsSchema,
  callBase,
  parseBaseEnvelope,
} from '@/lib/base-api';
import { createSession, destroySession, getSession } from '@/lib/session';
import { normalizeOperator, validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 20 slice S5 web-base-web, nền V2.2 54c209b75 — rà soát
 * session/security/typed guards đợt tiếp theo.
 *
 * Quy trình 6 bước: (1) Planning — rà session/safe-next/
 * identity-sig/envelope (base-api) + user-token/sso-adopt đối
 * chiếu test vòng 18/19; (2) Review — tự duyệt phạm vi chỉ các
 * lib trên + file test này, không Shell.tsx/globals.css/
 * middleware, không frontend từ điển/backend/docs vòng chung;
 * (3) Development — test đỏ trước, sửa tối thiểu fail-closed,
 * giữ dữ liệu rỗng hợp lệ; (4) Testing — targeted vitest + tsc,
 * không dựng Next.js, không đăng nhập thật, không POST thật
 * (AuthCenter/fetch/Redis đều giả lập); (5) Review — đọc lại
 * diff, tiếng Việt có dấu; (6) Publishing — chỉ commit branch
 * slice, không merge/push (parent tích hợp).
 *
 * Lỗ hổng tìm thấy ở bước rà soát:
 * - Bộ nhớ đệm JWT theo người dùng khóa bằng
 *   `userId ?? userCode` ghép `@` với cơ sở: userId rỗng (phiên
 *   SSO chỉ có UserCode) khiến mọi người dùng cùng cơ sở dùng
 *   chung một JWT của người đầu tiên; ranh giới `@` còn nhập
 *   nhằng giữa các cặp danh tính/cơ sở khác nhau. JWT dịch vụ
 *   cũng dùng chung một ô đệm cho mọi OrganizeId dù thân yêu
 *   cầu GetUserToken ràng cơ sở. Thiếu userCode còn lấy tên
 *   hiển thị làm Account xin token.
 * - `exp` JWT ở tương lai xa bất thường (lệch đặc tả) làm đệm
 *   token gần như vĩnh viễn; token trắng/chứa khoảng trắng vẫn
 *   qua schema rồi vào header Authorization.
 * - callBase gửi envelope với userCode rỗng (sau khi gỡ ký tự
 *   ẩn/quá dài) hoặc OrganizeId trắng xuống upstream bằng token
 *   dịch vụ, dù chú thích cleanIdentity nói guard phía trên sẽ
 *   fail-closed — guard đó chưa tồn tại.
 * - Envelope bọc gateway: httpStatus dạng chuỗi "500" bị bỏ qua
 *   rồi busData thành công vẫn được nhận; khóa trùng khác hoa-
 *   thường (httpStatus/HttpStatus, busData/BusData) mơ hồ vẫn
 *   lấy một phía lặng lẽ.
 * - Phiên SSO có UserId/UserCode chỉ toàn khoảng trắng vẫn được
 *   nhận (truthy), và token/access_token trong payload Redis
 *   được giữ nguyên trong operator của phiên BFF dù không
 *   caller nào dùng — bề mặt rò khóa phiên không cần thiết.
 * - Sao chép operator ở session.ts gán thẳng khóa `__proto__`
 *   làm đổi prototype của bản sao trong store.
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

/** JWT giả có exp 1 giờ và dấu nhận diện trong payload để khóa đệm. */
const TOKEN_EXP = Math.floor(Date.now() / 1000) + 3600;
function tokenFor(marker: string): string {
  const enc = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString('base64url');
  return `${enc({ alg: 'none' })}.${enc({ exp: TOKEN_EXP, sub: marker })}.chu-ky`;
}

function jwtWithExp(exp: number): string {
  const enc = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString('base64url');
  return `${enc({ alg: 'none' })}.${enc({ exp })}.chu-ky`;
}

async function freshUserToken() {
  vi.resetModules();
  return import('@/lib/user-token');
}

beforeEach(() => {
  mockPost.mockReset();
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('vòng 20 S5 JWT theo người dùng — không dùng chung giữa danh tính/cơ sở', () => {
  it('userId rỗng ở hai người dùng khác nhau không dùng chung JWT đệm', async () => {
    mockPost.mockImplementation(
      async (_path: string, body: { Data: { Account: string } }) => ({
        Token: tokenFor(body.Data.Account),
      }),
    );
    const { getUserToken } = await freshUserToken();
    const a = await getUserToken({
      userId: '',
      userCode: 'NV-A',
      userName: 'Người A',
      topOrganizeId: 'org-1',
    });
    const b = await getUserToken({
      userId: '',
      userCode: 'NV-B',
      userName: 'Người B',
      topOrganizeId: 'org-1',
    });
    expect(a).toBe(tokenFor('NV-A'));
    expect(b).toBe(tokenFor('NV-B'));
    expect(mockPost).toHaveBeenCalledTimes(2);
  });

  it('ranh giới danh tính/cơ sở chứa @ không nhập nhằng khóa đệm', async () => {
    mockPost.mockImplementation(
      async (
        _path: string,
        body: { OrganizeId: string; Data: { Account: string } },
      ) => ({ Token: tokenFor(`${body.Data.Account}-${body.OrganizeId}`) }),
    );
    const { getUserToken } = await freshUserToken();
    const a = await getUserToken({
      userId: 'a@b',
      userCode: 'NV',
      topOrganizeId: 'c',
    });
    const b = await getUserToken({
      userId: 'a',
      userCode: 'NV',
      topOrganizeId: 'b@c',
    });
    expect(a).toBe(tokenFor('NV-c'));
    expect(b).toBe(tokenFor('NV-b@c'));
    expect(mockPost).toHaveBeenCalledTimes(2);
  });

  it('thiếu/trắng userCode thì từ chối, không lấy tên hiển thị làm Account', async () => {
    const { getUserToken } = await freshUserToken();
    await expect(
      getUserToken({ userId: 'u-1', userCode: '   ', userName: 'Quản trị' }),
    ).rejects.toThrow('thiếu mã người dùng');
    await expect(
      getUserToken({ userId: 'u-1', userName: 'Quản trị' }),
    ).rejects.toThrow('thiếu mã người dùng');
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('trim danh tính/cơ sở trước khi xin và đệm; top trắng lùi về organizeId thật', async () => {
    mockPost.mockImplementation(
      async (
        _path: string,
        body: { OrganizeId: string; Data: { Account: string } },
      ) => ({ Token: tokenFor(`${body.Data.Account}-${body.OrganizeId}`) }),
    );
    const { getUserToken } = await freshUserToken();
    const first = await getUserToken({
      userId: ' u-1 ',
      userCode: ' NV-A ',
      userName: ' Người A ',
      topOrganizeId: '   ',
      organizeId: ' org-2 ',
    });
    const second = await getUserToken({
      userId: 'u-1',
      userCode: 'NV-A',
      userName: 'Người A',
      topOrganizeId: 'org-2',
    });
    expect(first).toBe(tokenFor('NV-A-org-2'));
    expect(second).toBe(first);
    expect(mockPost).toHaveBeenCalledTimes(1);
    const body = mockPost.mock.calls[0][1] as {
      OrganizeId: string;
      Data: { Account: string; UserCode: string; TopOrganizeId: string };
    };
    expect(body.OrganizeId).toBe('org-2');
    expect(body.Data).toMatchObject({
      Account: 'NV-A',
      UserCode: 'NV-A',
      TopOrganizeId: 'org-2',
    });
  });

  it('token trắng/chứa khoảng trắng bị schema từ chối, không vào đệm', async () => {
    const { getUserToken } = await freshUserToken();
    const operator = { userId: 'u-1', userCode: 'NV-A', topOrganizeId: 'org-1' };
    for (const bad of ['   ', 'abc def', ' abc', 'abc\n']) {
      mockPost.mockResolvedValueOnce({ Token: bad });
      await expect(getUserToken(operator)).rejects.toThrow();
    }
    mockPost.mockResolvedValueOnce({ Token: 'tok-hop-le' });
    await expect(getUserToken(operator)).resolves.toBe('tok-hop-le');
  });
});

describe('vòng 20 S5 JWT dịch vụ và hạn exp', () => {
  it('JWT dịch vụ theo từng OrganizeId, lặp lại cùng cơ sở mới dùng đệm', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r20');
    mockPost.mockImplementation(
      async (_path: string, body: { OrganizeId: string }) => ({
        Token: tokenFor(`svc-${body.OrganizeId || 'trong'}`),
      }),
    );
    const { getServiceToken } = await freshUserToken();
    await expect(getServiceToken('org-1')).resolves.toBe(tokenFor('svc-org-1'));
    await expect(getServiceToken('org-2')).resolves.toBe(tokenFor('svc-org-2'));
    await expect(getServiceToken(' org-1 ')).resolves.toBe(tokenFor('svc-org-1'));
    await expect(getServiceToken('')).resolves.toBe(tokenFor('svc-trong'));
    expect(mockPost).toHaveBeenCalledTimes(3);
  });

  it('chưa cấu hình tài khoản dịch vụ: app-token dùng chung, không phụ thuộc cơ sở', async () => {
    mockPost.mockResolvedValue({ Token: tokenFor('app') });
    const { getServiceToken } = await freshUserToken();
    await expect(getServiceToken('org-1')).resolves.toBe(tokenFor('app'));
    await expect(getServiceToken('org-2')).resolves.toBe(tokenFor('app'));
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost.mock.calls[0][0]).toBe('/api/Auth/GetAppToken');
  });

  it('exp tương lai xa bất thường không đệm gần vĩnh viễn; exp hợp lệ giữ nguyên', async () => {
    const { decodeJwtExp } = await freshUserToken();
    const nowSec = Math.floor(Date.now() / 1000);
    expect(decodeJwtExp(jwtWithExp(nowSec + 3600))).toBe(nowSec + 3600);
    expect(decodeJwtExp(jwtWithExp(9_999_999_999))).toBeNull();
    expect(decodeJwtExp(jwtWithExp(nowSec + 30 * 24 * 3600))).toBeNull();
    // Phần JWT rỗng/không phải base64url cũng không đọc hạn.
    expect(decodeJwtExp(`.${jwtWithExp(nowSec + 3600).split('.')[1]}.`)).toBeNull();
    expect(decodeJwtExp('a@@.b@@.c@@')).toBeNull();
  });
});

describe('vòng 20 S5 envelope Base — danh tính trắng và dạng bọc lệch kiểu', () => {
  it('callBase từ chối userCode rỗng/ẩn/trắng và OrganizeId trắng trước mọi fetch', async () => {
    vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    for (const ctx of [
      { identity: { userCode: '', userName: 'X' }, organizeId: 'org-1' },
      { identity: { userCode: '   ', userName: 'X' }, organizeId: 'org-1' },
      { identity: { userCode: '\u200b', userName: 'X' }, organizeId: 'org-1' },
      { identity: { userCode: 'x'.repeat(129), userName: 'X' }, organizeId: 'org-1' },
      { identity: { userCode: 'NV-A', userName: 'X' }, organizeId: '   ' },
      { identity: { userCode: 'NV-A', userName: 'X' }, organizeId: '' },
    ]) {
      await expect(
        callBase('Home_GetVisitNum', {}, ctx, 'any'),
      ).rejects.toThrow('thiếu danh tính');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('danh tính hợp lệ vẫn gọi được và data null thật của Home_GetVisitNum giữ nguyên', async () => {
    vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r20');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-gia-r20');
    const fetchMock = vi.fn(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () =>
        url.endsWith('/api/Auth/GetToken')
          ? { code: 10000, data: { token: 'svc-token-r20' } }
          : { code: 10000, data: null },
    }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      callBase(
        'Home_GetVisitNum',
        {},
        { identity: { userCode: ' NV-A ', userName: 'Người A' }, organizeId: ' org-1 ' },
        'any',
      ),
    ).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('httpStatus lệch kiểu/trùng khóa hoa-thường không nuốt lỗi gateway', () => {
    const okBus = { code: 10000, data: { message: 'OK' } };
    for (const bad of [
      { httpStatus: '500', busData: okBus },
      { httpStatus: null, busData: okBus },
      { httpStatus: 200.5, busData: okBus },
      { httpStatus: 200, HttpStatus: 500, busData: okBus },
      { httpStatus: 200, busData: okBus, BusData: { code: 40004, data: null } },
    ]) {
      expect(() => parseBaseEnvelope(bad, BaseAckSchema)).toThrow(
        'không đúng định dạng',
      );
    }
    // Dạng bọc hợp lệ và envelope trực tiếp vẫn qua; [] thật giữ.
    expect(
      parseBaseEnvelope(
        { httpStatus: 200, message: '', busData: okBus },
        BaseAckSchema,
      ),
    ).toEqual({ result: { message: 'OK' } });
    expect(parseBaseEnvelope({ code: 10000, data: [] }, BaseRowsSchema)).toEqual([]);
  });
});

describe('vòng 20 S5 phiên SSO và sao chép operator', () => {
  it('UserId/UserCode chỉ khoảng trắng bị từ chối, không refresh TTL', async () => {
    const expire = vi.fn().mockResolvedValue(1);
    const raw = JSON.stringify({
      UserId: '   ',
      UserCode: '',
      UserName: 'Người lạ',
      TopOrganizeId: 'org-1',
    });
    await expect(
      validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
        get: vi.fn().mockResolvedValue(raw),
        expire,
      }),
    ).resolves.toBeNull();
    expect(expire).not.toHaveBeenCalled();
  });

  it('token/access_token trong payload Redis không giữ trong operator phiên', () => {
    const op = normalizeOperator({
      UserId: 'u-1',
      UserCode: 'NV-A',
      UserName: 'Người A',
      token: 'khoa-phien-sso',
      access_token: 'khoa-truy-cap-sso',
    });
    expect(op?.userCode).toBe('NV-A');
    expect(op?.token ?? null).toBeNull();
    expect(op?.access_token ?? null).toBeNull();
    expect(JSON.stringify(op)).not.toContain('khoa-phien-sso');
    expect(JSON.stringify(op)).not.toContain('khoa-truy-cap-sso');
  });

  it('khóa __proto__ trong operator không đổi prototype bản sao phiên', () => {
    const operator = JSON.parse(
      '{"userId":"u-r20","userCode":"NV-R20","__proto__":{"isAdministrator":true}}',
    ) as never;
    const { id } = createSession(operator);
    const got = getSession(id) as unknown as Record<string, unknown>;
    expect(got.userCode).toBe('NV-R20');
    expect(got.isAdministrator).toBeUndefined();
    expect(Object.getPrototypeOf(got)).toBe(Object.prototype);
    expect(
      ({} as Record<string, unknown>).isAdministrator,
    ).toBeUndefined();
    destroySession(id);
  });
});

describe('vòng 20 S5 khóa đếm danh mục kiểm thử', () => {
  it('số file unit tối thiểu theo nền 54c209b75 cộng file này', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((f) =>
      f.endsWith('.test.ts'),
    );
    // Nền 54c209b75 có 254 file unit, thêm file này là 255. Khóa
    // mức tối thiểu để slice song song thêm file không đỏ oan khi
    // parent hợp nhất, nhưng xóa file hàng loạt thì test này đỏ.
    expect(unitFiles).toContain('round20-s5-security.test.ts');
    expect(unitFiles.length).toBeGreaterThanOrEqual(255);
  });
});
