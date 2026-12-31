import { describe, expect, it, vi } from 'vitest';
import {
  clearSsoMustChangePassword,
  normalizeOperator,
  validateSsoToken,
} from '@/lib/sso-adopt';

/**
 * Vòng 88 S1 web-base-web, nền d5e22d68d — residual mã danh
 * tính toàn ký tự vô hình ở đầu nhận phiên SSO, còn sót sau
 * vòng 85 S1 (biên store session đã coi mã toàn ký tự điều
 * khiển/định dạng vô hình/biến thể/dấu tổ hợp là trắng và
 * chuẩn hóa thành null): lib/sso-adopt.ts vẫn chỉ trim() nên
 * UserId/UserCode toàn ZWSP/word joiner/dấu tổ hợp trong
 * payload Redis qua chốt danh tính vòng 20 S5 (trim không xóa
 * các ký tự này), được gia hạn TTL Redis và trả operator
 * trắng danh tính cho route adopt — route hủy phiên BFF cũ
 * trước khi createSession vòng 85 ném lỗi thiếu mã, và một
 * trường vô hình cạnh mã thật sống nguyên trong operator nên
 * đối chiếu cùng người ở route hiểu là người khác. Đường xóa
 * cờ MustChangePassword trên Redis cũng chỉ trim(): danh tính
 * kỳ vọng toàn vô hình khớp mã vô hình trong Redis của người
 * khác (userCode khác hẳn) và xóa cờ hạn chế của họ. Nay mã
 * danh tính toàn ký tự vô hình ở đầu SSO là trắng như vòng
 * 85: cả hai trắng thì không nhận phiên/không gia hạn TTL,
 * một phía trắng chuẩn hóa thành null vắng mặt, đối chiếu
 * xóa cờ chỉ tính mã thật. Mã thật '0', false/[]/null thật
 * và []/0/false sai kiểu ở trường danh tính giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/sso-adopt.ts + test này, không merge/push,
 * không HO71) → Review (đối chiếu vòng 20/50/85 S1) →
 * Development (test đỏ trước, sửa tối thiểu fail-closed) →
 * Testing (targeted vitest + hồi quy sso-adopt/must-change,
 * tsc nếu RAM đủ) → Review (đọc lại diff, tiếng Việt đầy đủ
 * dấu) → Publishing (chỉ commit branch slice, parent tích
 * hợp).
 */
const TOKEN = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

function redisRaw(partial: Record<string, unknown>): string {
  return JSON.stringify({
    UserId: 'u-1',
    UserCode: '000000',
    IsAdministrator: false,
    RoleIdList: [],
    StaffId: null,
    MustChangePassword: false,
    ...partial,
  });
}

describe('vòng 88 S1 — mã danh tính toàn vô hình ở đầu nhận phiên SSO', () => {
  it('cả hai mã toàn vô hình: không nhận phiên, không gia hạn TTL', async () => {
    for (const blank of ['\u200b', '\u2060\u2060', '\u0301', '\u00ad', '\ufe0f', '\u0000']) {
      const raw = redisRaw({ UserId: blank, UserCode: blank });
      const expire = vi.fn().mockResolvedValue(1);
      const op = await validateSsoToken(TOKEN, {
        get: vi.fn().mockResolvedValue(raw),
        expire,
      } as never);
      expect(op, JSON.stringify(blank)).toBeNull();
      expect(expire, JSON.stringify(blank)).not.toHaveBeenCalled();
    }
  });

  it('một mã vô hình cạnh mã thật chuẩn hóa thành null, giá trị thật giữ nguyên', async () => {
    const raw = redisRaw({ UserId: '\u200b\u2060', UserCode: '0' });
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken(TOKEN, {
      get: vi.fn().mockResolvedValue(raw),
      expire,
    } as never);
    expect(op?.userId).toBeNull();
    expect(op?.userCode).toBe('0');
    expect(op?.isAdministrator).toBe(false);
    expect(op?.roleIdList).toEqual([]);
    expect(op?.staffId).toBeNull();
    expect(
      (op as Record<string, unknown> | null)?.mustChangePassword,
    ).toBe(false);
    expect(expire).toHaveBeenCalledTimes(1);
    // []/0/false ở trường danh tính vẫn sai kiểu -> null như cũ.
    for (const bad of [[], 0, false]) {
      expect(normalizeOperator({ UserId: bad, UserCode: '000000' })).toBeNull();
    }
    expect(normalizeOperator({ UserId: null, UserCode: '000000' })?.userId).toBeNull();
  });

  it('xóa cờ Redis không khớp bằng mã vô hình của người khác', async () => {
    const raw = redisRaw({
      UserId: '\u200b',
      UserCode: '999999',
      MustChangePassword: true,
    });
    const evalFn = vi.fn().mockResolvedValue(1);
    const cleared = await clearSsoMustChangePassword(
      TOKEN,
      { get: vi.fn().mockResolvedValue(raw), eval: evalFn } as never,
      { userId: '\u200b', userCode: '000000' },
    );
    expect(cleared).toBe(false);
    expect(evalFn).not.toHaveBeenCalled();
  });
});
