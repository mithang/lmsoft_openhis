import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSessionCookieHeader, sessionCookieHeader } from '@/lib/session';

/**
 * dot-1902 OR residual (stacked dot-1894 fb739919f, base V2.2
 * 544f734ca; verify dot-1894 CONDITIONAL).
 * - FIX-FORWARD bắt buộc (verify dot-1894 mục 3): needle test
 *   dot-1879 assert process.env.<KEY>?.trim() cho 6 URL, sau refactor
 *   envUrl(name) ở dot-1894 needle count=0 -> vitest đỏ xác định.
 *   Đã sửa sang envUrl('<KEY>', '<example>') đủ 6 URL trong chính
 *   dot1879-or-residual.test.ts; test này khóa lại để không hồi quy.
 *   Quét needle/stale toàn tests/unit web-or: 386 needle literal đơn
 *   (var->file theo thứ tự scope) 0 lệch; 7 needle template còn lại
 *   (dot1365/1528/1551/1586/1725/225) mở rộng đều có mặt; needle biến
 *   dot1418/1638/1649/1707 spot-check đúng. Chỉ dot1879 stale.
 * - Residual thật: NODE_ENV đệm khoảng trắng/khác hoa-thường so khớp
 *   trần ở session.ts (verify dot-1894 mục 3 ghi nhận) làm production
 *   mất Secure cookie phiên; header xóa cookie logout thiếu Secure
 *   không khớp cookie đã phát. Trim + lower dùng chung phát/xóa,
 *   development/thiếu env không Secure như cũ (HTTP loopback).
 * Không chạm users.ts/or-api.ts/baseapi.ts/Shell/HO71/allowlist/
 * backend, Lưu mẫu phí/BedCode, svcOrganizeId fallback, foldText
 * trùng; secret không trim; không probe GetNewFieldUniqueValueDB.
 * Payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

// dot-1982: NODE_ENV read-only trong ProcessEnv (typecheck đỏ ×6 khi
// gán/xóa trực tiếp) — dùng vi.stubEnv/unstubAllEnvs như dot509/537,
// stubEnv(undefined) = thiếu env. Hành vi assert giữ nguyên.
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot-1902 OR residual', () => {
  it('fix-forward needle dot1879: envUrl đủ 6 URL, hết needle process.env.<KEY> cũ', () => {
    const env = read('src/lib/env.ts');
    const dot1879 = read('tests/unit/dot1879-or-residual.test.ts');
    for (const [key, example] of [
      ['BASE_API_URL', 'http://127.0.0.1:7001'],
      ['SSO_URL', 'http://127.0.0.1:5208'],
      ['AUTHCENTER_URL', 'http://127.0.0.1:8015'],
      ['REDIS_URL', 'redis://127.0.0.1:6379'],
      ['MANAGE_API_URL', 'http://127.0.0.1:8016'],
      ['OR_API_URL', 'http://127.0.0.1:5331'],
    ]) {
      // Needle mới có mặt cả ở code lẫn test dot1879 đã sửa.
      expect(env).toContain(`envUrl('${key}', '${example}')`);
      expect(dot1879).toContain(`['${key}', '${example}']`);
      // Needle cũ count=0 ở env.ts (đúng điểm CONDITIONAL) và không
      // còn assert dạng cũ trong test dot1879.
      expect(env).not.toContain(`process.env.${key}?.trim()`);
    }
    expect(dot1879).toContain("expect(env).toContain(`envUrl('${key}', '${example}')`);");
    expect(env).toContain("process.env[name]?.trim().replace(/\\/+$/, '')");
    expect(env).toContain('process.env.SVC_NEXTJS_ACCOUNT?.trim()');
  });

  it('NODE_ENV đệm/khác hoa-thường vẫn Secure ở cả phát và xóa cookie', () => {
    const session = read('src/lib/session.ts');
    expect(session).toContain(
      "process.env.NODE_ENV?.trim().toLowerCase() === 'production'",
    );
    // Dạng so khớp trần cũ không còn (chuỗi này không nằm trong
    // comment session.ts nên needle âm không tự hủy).
    expect(session).not.toContain("process.env.NODE_ENV === 'production'");

    const expiresAt = Date.now() + 30 * 60 * 1000;
    for (const value of ['production', ' production ', '\tProduction\n', 'PRODUCTION']) {
      vi.stubEnv('NODE_ENV', value);
      expect(sessionCookieHeader('sid-fixture', expiresAt)).toContain('; Secure');
      expect(clearSessionCookieHeader()).toContain('; Secure');
      expect(clearSessionCookieHeader()).toContain('Max-Age=0');
    }
    for (const value of ['development', 'test', ' productionx ', '']) {
      vi.stubEnv('NODE_ENV', value);
      expect(sessionCookieHeader('sid-fixture', expiresAt)).not.toContain('Secure');
      expect(clearSessionCookieHeader()).not.toContain('Secure');
    }
    vi.stubEnv('NODE_ENV', undefined);
    expect(sessionCookieHeader('sid-fixture', expiresAt)).not.toContain('Secure');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
    // Thuộc tính còn lại nguyên như cũ.
    vi.stubEnv('NODE_ENV', 'production');
    expect(sessionCookieHeader('sid-fixture', expiresAt)).toMatch(
      /^ohis_next_session_or=sid-fixture; HttpOnly; SameSite=Lax; Path=\/; Max-Age=\d+; Secure$/,
    );
    expect(clearSessionCookieHeader()).toBe(
      'ohis_next_session_or=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure',
    );
  });
});
