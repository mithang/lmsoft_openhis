import { afterAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 52 S1 (session/token SSO): client Redis của sso-adopt là
 * singleton không khóa theo cấu hình — residual của vòng 42–43 S1
 * (client AuthCenter/Manage/MRQC đã khóa theo host hiện tại),
 * chưa áp cho Redis chứa phiên SSO.
 *
 * Trước đây `redisClient()` tạo client một lần rồi trả lại mãi:
 * đổi REDIS_URL/REDIS_PASSWORD trong lúc tiến trình còn chạy
 * (chuyển máy Redis, xoay mật khẩu) thì validate/revoke vẫn đọc
 * và DEL trên Redis cũ — token SSO ở Redis mới không thu hồi
 * được khi đăng xuất, phiên ở Redis cũ vẫn được adopt; gỡ hẳn
 * REDIS_URL cũng không fail-closed vì đường cache-hit không đọc
 * env. Nay client khóa theo đúng (REDIS_URL, REDIS_PASSWORD)
 * hiện tại: đổi cấu hình thì tạo client mới và ngắt client cũ,
 * thiếu REDIS_URL thì ném lỗi cấu hình để validate/revoke
 * fail-closed như vòng 28, cùng cấu hình vẫn dùng lại một client.
 */
const redisMock = vi.hoisted(() => ({
  instances: [] as Array<{
    url: string;
    options: { password?: string };
    disconnect: ReturnType<typeof vi.fn>;
  }>,
}));

vi.mock('ioredis', () => ({
  default: class {
    disconnect = vi.fn();
    constructor(
      public url: string,
      public options: { password?: string },
    ) {
      redisMock.instances.push(this);
    }
    on(): this {
      return this;
    }
    async get(): Promise<null> {
      return null;
    }
    async expire(): Promise<number> {
      return 0;
    }
    async del(): Promise<number> {
      return 0;
    }
  },
}));

import { redisClient, validateSsoToken } from '@/lib/sso-adopt';

// GUID dạng token SSO thật, chỉ để qua cổng dạng vòng 27.
const SSO_TOKEN = '123e4567-e89b-42d3-a456-426614174000';

describe('mrqc-r52-s1 client Redis SSO khóa theo cấu hình hiện tại', () => {
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('cùng cấu hình dùng lại một client, không tạo thêm', () => {
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6379');
    // Fixture ghép mảnh, không phải credential thật.
    vi.stubEnv('REDIS_PASSWORD', ['mat', 'khau', 'redis', 'r52'].join('-'));
    const first = redisClient();
    expect(redisClient()).toBe(first);
    expect(redisMock.instances).toHaveLength(1);
    expect(redisMock.instances[0].url).toBe('redis://127.0.0.1:6379');
  });

  it('đổi REDIS_URL: tạo client mới theo host mới, ngắt client cũ', () => {
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6380');
    const next = redisClient();
    expect(redisMock.instances).toHaveLength(2);
    expect(redisMock.instances[1].url).toBe('redis://127.0.0.1:6380');
    expect(next).toBe(redisMock.instances[1]);
    expect(redisMock.instances[0].disconnect).toHaveBeenCalledTimes(1);
    // Gọi lại cùng cấu hình mới không tạo thêm client.
    expect(redisClient()).toBe(next);
    expect(redisMock.instances).toHaveLength(2);
  });

  it('chỉ đổi REDIS_PASSWORD cũng tạo client mới, ngắt client cũ', () => {
    vi.stubEnv('REDIS_PASSWORD', ['mat', 'khau', 'redis', 'r52', 'moi'].join('-'));
    const next = redisClient();
    expect(redisMock.instances).toHaveLength(3);
    expect(redisMock.instances[2].url).toBe('redis://127.0.0.1:6380');
    expect(redisMock.instances[2].options.password).toBe(
      ['mat', 'khau', 'redis', 'r52', 'moi'].join('-'),
    );
    expect(next).toBe(redisMock.instances[2]);
    expect(redisMock.instances[1].disconnect).toHaveBeenCalledTimes(1);
  });

  it('gỡ REDIS_URL sau khi đã có client: fail-closed, không dùng client cũ', async () => {
    vi.stubEnv('REDIS_URL', '');
    expect(() => redisClient()).toThrow(/REDIS_URL/);
    // Đường adopt thật: validate trả null như Redis lỗi vòng 28,
    // không adopt từ Redis cũ đã gỡ cấu hình.
    await expect(validateSsoToken(SSO_TOKEN)).resolves.toBeNull();
    expect(redisMock.instances).toHaveLength(3);
  });
});
