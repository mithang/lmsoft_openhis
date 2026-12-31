import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stripClientIdentitySignature } from '@/lib/identity-sig';
import { operatorMustChangePassword } from '@/lib/must-change-password';
import { createSession, destroySession, getSession } from '@/lib/session';
import { normalizeOperator } from '@/lib/sso-adopt';

/**
 * Vòng 93 S7 web-base-web — sửa FAIL-BUILD lint trên nền
 * 38f3c0799 do web-checker vòng 93 phát hiện: bốn fold khóa
 * vòng 92 S1 (identity-sig.ts, must-change-password.ts,
 * session.ts, sso-adopt.ts) lọc ký tự cuối bằng regex chứa
 * dấu mốc điều khiển U+0001 nên `next build` đỏ
 * no-control-regex. Nay tách chuỗi theo dấu mốc, lọc từng
 * đoạn bằng regex chữ/số không chứa ký tự điều khiển rồi
 * nối lại bằng chính dấu mốc đó — tập ký tự được giữ và vị
 * trí dấu mốc không đổi, không thêm eslint-disable (tiền lệ
 * envelope-strip vòng 72, json-body vòng 73).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất bốn file lib trên + test này, không merge/push,
 * không HO71) → Review (đối chiếu tiền lệ bỏ control-regex
 * vòng 72/73) → Development (split/map/join theo dấu mốc)
 * → Testing (targeted vitest + hồi quy session vòng 92)
 * → Review (đọc lại diff, tiếng Việt đầy đủ dấu)
 * → Publishing (chỉ commit branch slice, parent tích hợp).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const FOLD_FILES = [
  'src/lib/identity-sig.ts',
  'src/lib/must-change-password.ts',
  'src/lib/session.ts',
  'src/lib/sso-adopt.ts',
];

describe('vòng 93 S7 — bỏ control-regex ở bốn fold khóa', () => {
  it('nguồn không còn regex chứa dấu mốc hay eslint-disable', () => {
    for (const rel of FOLD_FILES) {
      const source = read(rel);
      expect(source, rel).not.toContain(
        String.raw`/[^\p{L}\p{N}\u0001]`,
      );
      expect(source, rel).not.toContain('eslint-disable');
      // Cách lọc mới: tách theo dấu mốc, lọc từng đoạn, nối
      // lại bằng dấu mốc — dấu mốc không lọt vào regex nào.
      expect(source, rel).toContain(".split('\\u0001')");
      expect(source, rel).toContain(
        "part.replace(/[^\\p{L}\\p{N}]+/gu, '')",
      );
      expect(source, rel).toContain(".join('\\u0001')");
    }
  });

  it('cờ đổi mật khẩu: biến thể leet/dấu phân cách vẫn khớp, dấu mốc cuối không bị nuốt', () => {
    expect(
      operatorMustChangePassword({
        mustChangePassword: false,
        'mustChangePassw0rd': true,
      } as never),
    ).toBe(true);
    expect(
      operatorMustChangePassword({
        mustChangePassword: false,
        'mustChange/password': true,
      } as never),
    ).toBe(true);
    // '!' gấp thành dấu mốc ở cuối: dấu mốc được giữ nên
    // khóa dài hơn canonical một ký tự, không khớp — nếu
    // bước lọc nuốt dấu mốc thì khóa này sẽ khớp oan.
    expect(
      operatorMustChangePassword({
        mustChangePassword: false,
        'mustChangePassword!': true,
      } as never),
    ).toBe(false);
    expect(
      operatorMustChangePassword({
        mustChangePassword: false,
        'mustChangePassword\u0001': true,
      } as never),
    ).toBe(false);
  });

  it('strip chữ ký client: biến thể leet/dấu phân cách bị cắt, dấu mốc cuối giữ nguyên', () => {
    expect(
      stripClientIdentitySignature({
        identitySig: 'that',
        identitySi9: 'gia',
        'identity/sig': 'gia',
        'identitySig!': 'giu',
        identitySignature: 'giu',
        items: [],
        checkstate: 0,
        active: false,
        note: null,
      }),
    ).toEqual({
      'identitySig!': 'giu',
      identitySignature: 'giu',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
  });

  it('biên store phiên: dấu mốc khớp l, dấu phân cách bị lọc như cũ', () => {
    const session = createSession({
      userId: 'u-93',
      'mustChange/password': true,
      'ro1eIdList': ['R1'],
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    const stored = getSession(session.id) as Record<
      string,
      unknown
    > | null;
    expect(stored?.mustChangePassword).toBe(true);
    expect(stored?.roleIdList).toEqual(['R1']);
    expect(Object.keys(stored ?? {})).not.toContain(
      'mustChange/password',
    );
    expect(Object.keys(stored ?? {})).not.toContain('ro1eIdList');
    expect(stored).toMatchObject({
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(session.id);
  });

  it('đầu nhận phiên SSO: biến thể dấu phân cách gom về canonical, dấu mốc cuối không khớp', () => {
    const adopted = normalizeOperator({
      UserId: 'u-93',
      'mustChange/password': true,
      'ro1eIdList': ['R1'],
    }) as Record<string, unknown> | null;
    expect(adopted?.userId).toBe('u-93');
    expect(adopted?.mustChangePassword).toBe(true);
    expect(adopted?.roleIdList).toEqual(['R1']);

    const trailing = normalizeOperator({
      UserId: 'u-93',
      'mustChangePassword!': true,
    }) as Record<string, unknown> | null;
    expect(trailing).not.toBeNull();
    expect(trailing?.mustChangePassword).toBeUndefined();
  });
});
