import { describe, expect, it, vi } from 'vitest';
import { clearSsoMustChangePassword } from '@/lib/sso-adopt';

/**
 * Vòng 50 S1 web-base-web, nền V2.2 6c9583fc8 — review
 * session/BFF/CSRF, phạm vi lib liên quan session/auth.
 *
 * Khuyết thật: clearMustChangeSession (lib/must-change-password.ts)
 * sau khi người dùng tự đổi mật khẩu thành công thì xóa cờ
 * MustChangePassword trên bản operator SSO trong Redis theo cookie
 * SSO trình kèm, nhưng không hề đối chiếu bản Redis đó có thuộc
 * đúng người vừa đổi mật khẩu hay không. Cookie phiên BFF và cookie
 * SSO là hai cookie độc lập: trên máy dùng chung, cookie SSO có
 * thể đã thuộc người khác (đúng tình huống vòng 31 S5 đã phải xử
 * lý ở sso-adopt bằng sameIdentity) trong khi phiên BFF vẫn là
 * người cũ. Khi đó cờ hạn chế của người kia bị xóa oan trong
 * snapshot Redis dù cột DB của họ vẫn bật; lần nhận phiên kế tiếp
 * chỉ được cứu khi enrich authoritative từ DB còn hoạt động, enrich
 * lỗi/thiếu (undefined) thì snapshot false được tin và phiên hạn
 * chế bị bỏ qua.
 *
 * Sửa tối thiểu: đường sản xuất truyền danh tính kỳ vọng của người
 * vừa đổi mật khẩu; clearSsoMustChangePassword đối chiếu danh tính
 * trong bản Redis (userId quyết định khi cả hai phía có, thiếu mới
 * đối chiếu userCode, biến thể hoa-thường lệch nhau là mơ hồ) và
 * không khớp/không chứng minh được thì không ghi CAS. Caller trực
 * tiếp không truyền danh tính kỳ vọng giữ hợp đồng cũ vòng 28 S2.
 */

const TOKEN = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

function fakeRedis(raw: string) {
  const evalFn = vi.fn().mockResolvedValue(1);
  return {
    client: { get: vi.fn().mockResolvedValue(raw), eval: evalFn },
    evalFn,
  };
}

describe('vòng 50 S1 — xóa cờ MustChangePassword Redis phải đúng người', () => {
  it('cookie SSO thuộc người khác: không xóa cờ của người kia, không ghi CAS', async () => {
    const raw = JSON.stringify({
      UserId: 'user-nguoi-kia',
      UserCode: 'NVKIA',
      MustChangePassword: true,
    });
    const { client, evalFn } = fakeRedis(raw);
    const ok = await clearSsoMustChangePassword(TOKEN, client, {
      userId: 'user-vua-doi-mat-khau',
      userCode: 'NVDOI',
    });
    expect(ok).toBe(false);
    expect(evalFn).not.toHaveBeenCalled();
  });

  it('đúng userId: xóa cờ như cũ qua CAS giữ nguyên hạn trượt', async () => {
    const raw = JSON.stringify({
      UserId: 'user-vua-doi-mat-khau',
      UserCode: 'NVDOI',
      MustChangePassword: true,
    });
    const { client, evalFn } = fakeRedis(raw);
    const ok = await clearSsoMustChangePassword(TOKEN, client, {
      userId: ' user-vua-doi-mat-khau ',
      userCode: 'NVDOI',
    });
    expect(ok).toBe(true);
    expect(evalFn).toHaveBeenCalledTimes(1);
    const next = JSON.parse(evalFn.mock.calls[0][4] as string);
    expect(next.MustChangePassword).toBe(false);
    expect(next.UserId).toBe('user-vua-doi-mat-khau');
  });

  it('thiếu userId một phía: đối chiếu userCode, khớp mới xóa, lệch thì không', async () => {
    const raw = JSON.stringify({
      UserCode: 'NVDOI',
      MustChangePassword: true,
    });
    const match = fakeRedis(raw);
    expect(
      await clearSsoMustChangePassword(TOKEN, match.client, {
        userCode: 'NVDOI',
      }),
    ).toBe(true);
    expect(match.evalFn).toHaveBeenCalledTimes(1);

    const mismatch = fakeRedis(raw);
    expect(
      await clearSsoMustChangePassword(TOKEN, mismatch.client, {
        userCode: 'NVKIA',
      }),
    ).toBe(false);
    expect(mismatch.evalFn).not.toHaveBeenCalled();
  });

  it('danh tính kỳ vọng trắng hoặc bản Redis mơ hồ biến thể hoa-thường: fail-closed', async () => {
    const raw = JSON.stringify({
      UserId: 'user-vua-doi-mat-khau',
      UserCode: 'NVDOI',
      MustChangePassword: true,
    });
    const blank = fakeRedis(raw);
    expect(
      await clearSsoMustChangePassword(TOKEN, blank.client, {
        userId: '  ',
        userCode: '',
      }),
    ).toBe(false);
    expect(blank.evalFn).not.toHaveBeenCalled();

    const ambiguousRaw = JSON.stringify({
      UserId: 'user-vua-doi-mat-khau',
      userid: 'user-nguoi-kia',
      UserCode: 'NVDOI',
      MustChangePassword: true,
    });
    const ambiguous = fakeRedis(ambiguousRaw);
    expect(
      await clearSsoMustChangePassword(TOKEN, ambiguous.client, {
        userId: 'user-vua-doi-mat-khau',
        userCode: 'NVDOI',
      }),
    ).toBe(false);
    expect(ambiguous.evalFn).not.toHaveBeenCalled();
  });

  it('không truyền danh tính kỳ vọng: giữ hợp đồng caller trực tiếp vòng 28 S2', async () => {
    const raw = JSON.stringify({
      UserId: 'user-bat-ky',
      MustChangePassword: true,
    });
    const { client, evalFn } = fakeRedis(raw);
    expect(await clearSsoMustChangePassword(TOKEN, client)).toBe(true);
    expect(evalFn).toHaveBeenCalledTimes(1);
  });
});
