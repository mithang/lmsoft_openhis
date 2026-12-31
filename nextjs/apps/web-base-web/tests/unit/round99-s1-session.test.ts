import { describe, expect, it, vi } from 'vitest';
import { clearSsoMustChangePassword } from '@/lib/sso-adopt';

/**
 * Vòng 99 S1 web-base-web, nền V2.2 f43c78c8a — residual
 * vòng 50 S1 đối chiếu danh tính trước khi xóa cờ
 * MustChangePassword trên bản operator SSO trong Redis:
 * chốt hiện tại để userId quyết định tuyệt đối khi cả hai
 * phía có userId nên userCode xung đột bị bỏ qua. Snapshot
 * Redis mang cùng userId nhưng userCode của người khác là
 * payload mơ hồ hai danh tính, đúng dạng chốt chứng minh
 * cùng người vòng 60/62 ở biên store session từ chối (khớp
 * một trường và không xung đột trường còn lại); trước đây
 * cờ hạn chế trên snapshot mơ hồ đó vẫn bị xóa qua CAS dù
 * cột DB của người mang userCode kia có thể vẫn bật, và
 * lần nhận phiên kế tiếp chỉ được cứu khi enrich
 * authoritative từ DB còn hoạt động. Nay xung đột ở bất kỳ
 * trường danh tính nào cả hai phía đều trình cũng
 * fail-closed không ghi CAS; khớp cả hai trường, khớp một
 * trường khi phía còn lại vắng/trắng, cờ false/thiếu thật
 * và caller không truyền danh tính kỳ vọng (hợp đồng vòng
 * 28 S2) giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/sso-adopt.ts + test này, không merge/push,
 * không HO71, không login, không build) → Review (đối
 * chiếu vòng 50/60/62/88 S1) → Development (test đỏ trước,
 * sửa tối thiểu fail-closed) → Testing (targeted vitest +
 * hồi quy vòng 50 S1, tsc/eslint nếu RAM cho phép) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 */

const TOKEN = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

function fakeRedis(raw: string) {
  const evalFn = vi.fn().mockResolvedValue(1);
  return {
    client: { get: vi.fn().mockResolvedValue(raw), eval: evalFn },
    evalFn,
  };
}

describe('vòng 99 S1 — xóa cờ Redis không bỏ qua userCode xung đột', () => {
  it('cùng userId nhưng userCode của người khác: không xóa cờ, không ghi CAS', async () => {
    const raw = JSON.stringify({
      UserId: 'user-99',
      UserCode: 'NVNGUOIKIA',
      MustChangePassword: true,
    });
    const { client, evalFn } = fakeRedis(raw);
    const ok = await clearSsoMustChangePassword(TOKEN, client, {
      userId: 'user-99',
      userCode: 'NV99',
    });
    expect(ok).toBe(false);
    expect(evalFn).not.toHaveBeenCalled();
  });

  it('biến thể fold của userCode xung đột cũng không xóa cờ', async () => {
    const raw = JSON.stringify({
      UserId: 'user-99',
      'user-code': 'NVNGUOIKIA',
      MustChangePassword: true,
    });
    const { client, evalFn } = fakeRedis(raw);
    const ok = await clearSsoMustChangePassword(TOKEN, client, {
      userId: 'user-99',
      userCode: 'NV99',
    });
    expect(ok).toBe(false);
    expect(evalFn).not.toHaveBeenCalled();
  });

  it('khớp cả hai trường, hoặc một trường khi phía còn lại vắng/trắng: xóa như cũ', async () => {
    const both = fakeRedis(
      JSON.stringify({
        UserId: 'user-99',
        UserCode: 'NV99',
        MustChangePassword: true,
      }),
    );
    expect(
      await clearSsoMustChangePassword(TOKEN, both.client, {
        userId: ' user-99 ',
        userCode: ' NV99 ',
      }),
    ).toBe(true);
    expect(both.evalFn).toHaveBeenCalledTimes(1);

    const codeAbsent = fakeRedis(
      JSON.stringify({ UserId: 'user-99', MustChangePassword: true }),
    );
    expect(
      await clearSsoMustChangePassword(TOKEN, codeAbsent.client, {
        userId: 'user-99',
        userCode: 'NV99',
      }),
    ).toBe(true);
    expect(codeAbsent.evalFn).toHaveBeenCalledTimes(1);

    const expectedCodeBlank = fakeRedis(
      JSON.stringify({
        UserId: 'user-99',
        UserCode: 'NV99',
        MustChangePassword: true,
      }),
    );
    expect(
      await clearSsoMustChangePassword(TOKEN, expectedCodeBlank.client, {
        userId: 'user-99',
        userCode: '  ',
      }),
    ).toBe(true);
    expect(expectedCodeBlank.evalFn).toHaveBeenCalledTimes(1);
  });

  it('cờ false/thiếu thật và caller không truyền danh tính giữ nguyên', async () => {
    const flagFalse = fakeRedis(
      JSON.stringify({
        UserId: 'user-99',
        UserCode: 'NVNGUOIKIA',
        MustChangePassword: false,
      }),
    );
    expect(
      await clearSsoMustChangePassword(TOKEN, flagFalse.client, {
        userId: 'user-99',
        userCode: 'NV99',
      }),
    ).toBe(false);
    expect(flagFalse.evalFn).not.toHaveBeenCalled();

    const noExpected = fakeRedis(
      JSON.stringify({ UserId: 'user-99', MustChangePassword: true }),
    );
    expect(await clearSsoMustChangePassword(TOKEN, noExpected.client)).toBe(
      true,
    );
    expect(noExpected.evalFn).toHaveBeenCalledTimes(1);
  });
});
