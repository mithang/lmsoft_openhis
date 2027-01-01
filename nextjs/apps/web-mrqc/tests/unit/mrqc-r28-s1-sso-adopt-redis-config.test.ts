import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 28 S1: `validateSsoToken` hứa trả null khi lỗi (route adopt
 * về form login), nhưng client Redis thật được lấy ở
 * `client ?? redisClient()` NẰM NGOÀI try bao quanh GET. Hai lỗi
 * cấu hình ném đồng bộ ngay tại đó, vỡ hợp đồng null-khi-lỗi:
 * - thiếu REDIS_URL: `redisUrl()` (env.ts) throw "Thiếu cấu hình";
 * - REDIS_URL sai dạng: constructor ioredis throw "Invalid URL".
 * Route hiện còn try/catch đỡ nên chưa thành 500, nhưng mọi
 * caller khác (và chính hợp đồng hàm) bị ném thay vì nhận null,
 * kèm log lỗi "bất ngờ" cho một tình trạng cấu hình đã biết.
 *
 * Mỗi test resetModules + import động để singleton `_client`
 * trong sso-adopt không rò giữa các trường hợp cấu hình.
 */
const GUID = '11111111-2222-4333-8444-555555555555';

async function loadValidate() {
  vi.resetModules();
  const mod = await import('@/lib/sso-adopt');
  return mod.validateSsoToken;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('mrqc-r28-s1 — validateSsoToken khi cấu hình Redis hỏng', () => {
  it('thiếu REDIS_URL -> null, không ném vỡ luồng adopt', async () => {
    vi.stubEnv('REDIS_URL', '');
    const validateSsoToken = await loadValidate();
    await expect(validateSsoToken(GUID)).resolves.toBeNull();
  });

  it('REDIS_URL sai dạng (ioredis Invalid URL) -> null, không ném', async () => {
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:notaport');
    const validateSsoToken = await loadValidate();
    await expect(validateSsoToken(GUID)).resolves.toBeNull();
  });

  it('client chích vào vẫn dùng được khi REDIS_URL thiếu (không chạm cấu hình)', async () => {
    vi.stubEnv('REDIS_URL', '');
    const validateSsoToken = await loadValidate();
    const get = vi.fn().mockResolvedValue(null);
    await expect(
      validateSsoToken(GUID, { get, expire: vi.fn() }),
    ).resolves.toBeNull();
    expect(get).toHaveBeenCalledWith(`OHIS:${GUID}`);
  });

  it('token sai dạng GUID -> null trước khi chạm cấu hình Redis', async () => {
    vi.stubEnv('REDIS_URL', '');
    const validateSsoToken = await loadValidate();
    await expect(validateSsoToken('khong-phai-guid')).resolves.toBeNull();
  });
});
