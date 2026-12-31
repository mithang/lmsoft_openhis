import { afterEach, describe, expect, it, vi } from 'vitest';
import { getUserInfoByToken, UserIdentitySchema } from '@/lib/baseapi';
import { toPublicUser } from '@/lib/users';

/**
 * Vòng 52 S4 (web-base-web): hai payload API còn lỏng ở biên BFF.
 *
 * 1) toPublicUser (lib/users.ts) chỉ xóa đúng `userPassword`/
 *    `userSecretkey` cấp ngoài nên biến thể hoa-thường/gạch,
 *    khóa token/secret khác và object lồng vẫn qua passthrough
 *    ra /api/nguoi-dung. Nay cắt đệ quy như Safe() HOSP.API,
 *    giữ cờ mustChangePassword + field lạ hợp lệ.
 * 2) getUserInfoByToken (lib/baseapi.ts) dùng z.unknown() nên
 *    payload success rỗng danh tính (kể cả SUCCESS của lỗi điều
 *    kiện ngược GetUserDataCache) vẫn là token hợp lệ. Nay
 *    UserIdentitySchema typed fail-closed, token trắng không
 *    gọi upstream, khóa token trong payload bị cắt.
 */

const row = {
  gh: '000000',
  name: 'Quản trị viên',
  departmentCode: 'KS01',
  departmentName: 'Khoa Nội',
  organizeId: 'ORG1',
  organizeName: null,
  id: 'U1',
  topOrganizeId: 'ORG-TOP',
  account: '000000',
  languageType: null,
  locked: false,
  zt: '1',
};

describe('round52 S4 toPublicUser cắt bí mật mọi biến thể/cấp lồng', () => {
  it('biến thể hoa-thường/gạch + token/secret/accessKey đều bị cắt, cờ + field lạ giữ', () => {
    const pub = toPublicUser({
      ...row,
      userPassword: 'HASH1',
      UserPassword: 'HASH2',
      USER_PASSWORD: 'HASH3',
      'user-password': 'HASH4',
      userSecretkey: 'SECRET1',
      UserSecretKey: 'SECRET2',
      accessToken: 'TOKEN1',
      access_token: 'TOKEN2',
      refreshToken: 'TOKEN3',
      appSecret: 'SECRET3',
      accessKey: 'KEY1',
      api_key: 'KEY2',
      mustChangePassword: true,
      description: 'Ghi chú thật',
      px: 0,
    }) as Record<string, unknown>;
    const serialized = JSON.stringify(pub);
    for (const leaked of [
      'HASH1', 'HASH2', 'HASH3', 'HASH4', 'SECRET1', 'SECRET2',
      'TOKEN1', 'TOKEN2', 'TOKEN3', 'SECRET3', 'KEY1', 'KEY2',
    ]) {
      expect(serialized).not.toContain(leaked);
    }
    expect(pub.account).toBe('000000');
    expect(pub.mustChangePassword).toBe(true);
    expect(pub.description).toBe('Ghi chú thật');
    expect(pub.px).toBe(0);
  });

  it('object/mảng lồng bị cắt đệ quy, không sửa object gốc', () => {
    const raw = {
      ...row,
      logOnEntity: { UserPassword: 'HASH-LONG', UserSecretkey: 'SECRET-LONG', zt: '1' },
      history: [{ token: 'TOKEN-LONG', note: 'giữ' }, null, 'x'],
    };
    const pub = toPublicUser(raw) as Record<string, unknown>;
    expect(pub.logOnEntity).toEqual({ zt: '1' });
    expect(pub.history).toEqual([{ note: 'giữ' }, null, 'x']);
    expect(raw.logOnEntity.UserPassword).toBe('HASH-LONG');
  });

  it('lồng quá sâu thành null fail-closed, không tràn ngăn xếp/giữ phần chưa kiểm', () => {
    let deep: Record<string, unknown> = { userPassword: 'HASH-SAU' };
    for (let i = 0; i < 80; i += 1) deep = { child: deep };
    const pub = toPublicUser({ ...row, deep }) as Record<string, unknown>;
    expect(JSON.stringify(pub)).not.toContain('HASH-SAU');
    expect(pub.account).toBe('000000');
  });
});

describe('round52 S4 UserIdentitySchema typed fail-closed', () => {
  it('danh tính thật qua, khóa token/password bị cắt khỏi bản parse', () => {
    const parsed = UserIdentitySchema.parse({
      account: ' 000000 ',
      organizeId: 'ORG1',
      mustChangePassword: false,
      token: 'TOKEN-KHONG-GIU',
      access_token: 'TOKEN-KHONG-GIU-2',
      userPassword: 'HASH-KHONG-GIU',
    }) as Record<string, unknown>;
    expect(parsed.account).toBe(' 000000 ');
    expect('token' in parsed).toBe(false);
    expect('access_token' in parsed).toBe(false);
    expect('userPassword' in parsed).toBe(false);
    // PascalCase như Newtonsoft serialize mặc định cũng là danh tính thật.
    expect(UserIdentitySchema.safeParse({ UserCode: 'NV01' }).success).toBe(true);
    expect(UserIdentitySchema.safeParse({ userId: 'U1', UserId: 'U1' }).success).toBe(true);
  });

  it('payload rỗng danh tính / sai kiểu / biến thể lệch nhau đều fail', () => {
    for (const bad of [
      null, undefined, false, true, 0, 1, '', 'null', [], [{}], {},
      // SUCCESS của lỗi điều kiện ngược GetUserDataCache.
      { account: null, organizeId: null, mustChangePassword: false },
      { account: '   ', userCode: '', userId: null },
      { account: 123 },
      { account: '000000', mustChangePassword: 'false' },
      { account: '000000', Account: 'NV9999' },
      { userName: 'Quản trị viên', organizeId: 'ORG1' },
    ]) {
      expect(UserIdentitySchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('round52 S4 getUserInfoByToken không tin payload lỏng', () => {
  const originalBaseApiUrl = process.env.BASE_API_URL;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalBaseApiUrl === undefined) delete process.env.BASE_API_URL;
    else process.env.BASE_API_URL = originalBaseApiUrl;
  });

  function stubUpstream(data: unknown, code = 10000) {
    process.env.BASE_API_URL = 'http://127.0.0.1:7001';
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ code, msg: '', data }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('token trắng/chứa khoảng trắng -> false, không gọi upstream', async () => {
    const fetchMock = stubUpstream({ account: '000000' });
    await expect(getUserInfoByToken('')).resolves.toBe(false);
    await expect(getUserInfoByToken('   ')).resolves.toBe(false);
    await expect(getUserInfoByToken('abc def')).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('success rỗng danh tính -> false; danh tính thật -> true; code lỗi -> false', async () => {
    stubUpstream({ account: null, organizeId: null, mustChangePassword: false });
    await expect(getUserInfoByToken('token-that')).resolves.toBe(false);

    stubUpstream(false);
    await expect(getUserInfoByToken('token-that')).resolves.toBe(false);

    stubUpstream({ account: '000000', organizeId: 'ORG1', token: 'TOKEN-UPSTREAM' });
    await expect(getUserInfoByToken(' token-that ')).resolves.toBe(true);

    stubUpstream({ account: '000000' }, 40001);
    await expect(getUserInfoByToken('token-that')).resolves.toBe(false);
  });
});
