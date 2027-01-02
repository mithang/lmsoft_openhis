import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { destroySession } from '@/lib/session';
import {
  blockKnownSsoTokensByIdentity,
  resolveSsoAdoptSession,
  revokeSsoToken,
  validateSsoToken,
} from '@/lib/sso-adopt';

/**
 * Vòng 84 S1 (residual vòng 45/81/82): dấu thu hồi token SSO
 * mới được kiểm ở resolveSsoAdoptSession SAU khi
 * validateSsoToken đã đọc Redis và gia hạn TTL khóa token,
 * còn chính validateSsoToken không kiểm dấu thu hồi ở bất kỳ
 * điểm nào. Token đã đăng xuất mà DEL khóa Redis lỗi (hoặc
 * đọc danh tính lúc đăng xuất lỗi nên không ghi được mốc
 * đăng xuất, chỉ còn vân tay thu hồi) vì vậy vẫn được
 * validate trả operator và EXPIRE gia hạn mỗi lần trình lại:
 * token lẽ ra tự hết hạn trượt 30 phút sau DEL lỗi lại sống
 * mãi nếu trình đều, và caller đăng nhập trực tiếp vòng 79
 * còn thấy danh tính của token đã thu hồi để quyết định giữ
 * cookie SSO. Nay validateSsoToken tự fail-closed theo dấu
 * thu hồi trước khi chạm Redis, trước khi gia hạn TTL và tại
 * điểm quyết định (thu hồi đua trong lúc validate), vẫn ghi
 * lại mốc đăng xuất đang chờ vòng 83 khi trình token đã thu
 * hồi. GUID token không tái sử dụng nên đăng nhập lại hợp lệ
 * (token mới) và người khác trùng userCode không bị chạm.
 * Redis giả, không đăng nhập thật, token giả ghép mảnh.
 */

function fakeToken(suffix: string): string {
  return ['c4444444', '5555', '4666', '8777', `8888888888${suffix}`].join('-');
}

function redisOperator(
  userId: string,
  userCode: string,
  loginTime: string,
): string {
  return JSON.stringify({
    UserId: userId,
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-r84',
    TopOrganizeId: 'org-r84',
    LoginTime: loginTime,
  });
}

function fakeRedis(raw: string | null) {
  return {
    get: vi.fn().mockResolvedValue(raw),
    expire: vi.fn().mockResolvedValue(1),
    del: vi.fn().mockResolvedValue(1),
  };
}

/** Client chỉ có del và DEL lỗi: khóa token còn sống trong Redis. */
function delFailingClient() {
  return {
    del: vi.fn().mockRejectedValue(new Error('Redis không xóa được')),
  };
}

describe('mrqc r84 s1 — validateSsoToken tự chặn token đã thu hồi', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('token đã thu hồi, DEL lỗi nên khóa còn sống: validate trả null, không đọc/gia hạn TTL Redis', async () => {
    const token = fakeToken('01');
    // Thu hồi khi không đọc được danh tính chủ token (client
    // chỉ có del, token chưa từng validate ở cổng này) nên
    // không có mốc đăng xuất vòng 81 — chỉ vân tay thu hồi
    // vòng 45 bảo vệ, và DEL lỗi để khóa còn nguyên.
    await expect(revokeSsoToken(token, delFailingClient())).resolves.toBe(
      false,
    );
    const raw = redisOperator(
      'user-r84-a',
      '000841',
      new Date(Date.now() - 60_000).toISOString(),
    );
    const redis = fakeRedis(raw);
    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
    expect(redis.get).not.toHaveBeenCalled();
    expect(redis.expire).not.toHaveBeenCalled();
    // Bản viết hoa của cùng GUID là cùng credential đã thu hồi.
    await expect(
      validateSsoToken(token.toUpperCase(), redis),
    ).resolves.toBeNull();
    expect(redis.get).not.toHaveBeenCalled();
    expect(redis.expire).not.toHaveBeenCalled();
  });

  it('thu hồi đua trong lúc validate đang gia hạn TTL: điểm quyết định vẫn fail-closed', async () => {
    const token = fakeToken('02');
    const raw = redisOperator(
      'user-r84-b',
      '000842',
      new Date(Date.now() - 60_000).toISOString(),
    );
    const redis = fakeRedis(raw);
    redis.expire.mockImplementation(async () => {
      // Đăng xuất thu hồi token ngay trong lúc validate chờ
      // EXPIRE; phần đồng bộ của revoke ghi dấu thu hồi ngay.
      void revokeSsoToken(token, delFailingClient());
      return 1;
    });
    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
  });

  it('trình token đã thu hồi vẫn ghi lại mốc đăng xuất đang chờ vòng 83', async () => {
    // Mốc đăng xuất ghi Redis lỗi nằm trong hàng chờ.
    await blockKnownSsoTokensByIdentity(
      { userId: 'user-r84-c', userCode: '000843' },
      { eval: vi.fn().mockRejectedValue(new Error('Redis chưa hồi phục')) },
    );
    const token = fakeToken('03');
    await revokeSsoToken(token, delFailingClient());
    const redis = {
      ...fakeRedis(
        redisOperator(
          'user-r84-d',
          '000844',
          new Date(Date.now() - 60_000).toISOString(),
        ),
      ),
      eval: vi.fn(async (_script: string, numKeys: number) => numKeys),
    };
    await expect(validateSsoToken(token, redis)).resolves.toBeNull();
    expect(redis.eval).toHaveBeenCalled();
    expect(redis.get).not.toHaveBeenCalled();
    expect(redis.expire).not.toHaveBeenCalled();
  });

  it('đăng nhập lại hợp lệ bằng token mới cùng người: adopt bình thường', async () => {
    const oldToken = fakeToken('04');
    await revokeSsoToken(oldToken, delFailingClient());
    const newToken = fakeToken('05');
    const raw = redisOperator(
      'user-r84-e',
      '000845',
      new Date(Date.now() + 5_000).toISOString(),
    );
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: newToken,
      client: fakeRedis(raw),
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') destroySession(adopted.sessionId);
  });

  it('người khác trùng userCode, token riêng chưa thu hồi: validate bình thường', async () => {
    const revokedToken = fakeToken('06');
    const revokedRaw = redisOperator(
      'user-r84-f',
      '000846',
      new Date(Date.now() - 60_000).toISOString(),
    );
    // Thu hồi đầy đủ (đọc được danh tính, ghi mốc đăng xuất
    // cho user-r84-f) như đăng xuất thật.
    await revokeSsoToken(revokedToken, fakeRedis(revokedRaw));
    const otherToken = fakeToken('07');
    const otherRaw = redisOperator(
      'user-r84-g',
      '000846',
      new Date(Date.now() - 60_000).toISOString(),
    );
    const redis = fakeRedis(otherRaw);
    await expect(validateSsoToken(otherToken, redis)).resolves.toMatchObject(
      { userId: 'user-r84-g', userCode: '000846' },
    );
    expect(redis.expire).toHaveBeenCalled();
  });
});
