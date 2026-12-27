import { isIP } from 'node:net';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { auditAuthzEvent } from '@/lib/authz-audit';
import { auditCsrfForbidden, auditWriteDenied401 } from '@/lib/csrf';

/**
 * dot-2899 review159 slice6 X-23 (audit còn lại sau dot-2892) +
 * X-34 prep (inventory xóa Web MVC ở docs/test-deploy-matrix.md,
 * không xóa gì). Quy trình 6 bước: Planning (kiểm kê 401/403/
 * denied + log injection + PII/secret trong audit middleware) ->
 * Review (senior tự approve quyết định dưới) -> Development ->
 * Testing (FAIL-on-base rồi targeted PASS) -> Review ->
 * Publishing (parent merge/rebuild/live-check, worker không
 * merge/push/xóa MVC).
 *
 * Defect thật còn lại sau dot-2892:
 * 1. csrf_audit (403 nguồn lạ — nghiêm trọng hơn 401) không có IP
 *    nguồn, trong khi write_audit 401 + authz_audit đều có; method/
 *    reason ghi nguyên văn (U+2028 trong method sống trong dòng
 *    JSON, parser tách dòng giả mạo được như actor dot-2892).
 * 2. IP write_audit chỉ lọc ký tự [0-9a-fA-F:.] nên "999.999.999.999",
 *    "::::", "deadbeef" đều vào trường ip (giả mạo ôi nhiễm audit,
 *    parser IP hạ nguồn vỡ), và XFF rác chặn mất x-real-ip hợp lệ
 *    (lệch resolveWebClientIp node:net isIP + fallback của base-bff).
 * 3. pathname audit echo nguyên segment động/PII/secret client khai:
 *    /api/nguoi-dung/<account> (định danh người dùng), CCCD/SĐT dài,
 *    token/JWT đặt trong path đều vào stdout audit — trái nguyên
 *    tắc whitelist không PII/secret của authz-audit. Quyết định
 *    senior: segment động đã biết -> template [account]/[sfxmCode]/
 *    [ypCode], segment dạng CCCD/SĐT/email/JWT/token dài ->
 *    [redacted]; route tĩnh giữ nguyên để chẩn đoán (không đổi
 *    kỳ vọng dot-2869/2886/2892 cho path thường).
 * 4. authz_audit trường ip chỉ qua clean() — caller tương lai đưa
 *    ip rác/chèn khoảng trắng vẫn vào log; validate IP chặt như
 *    write_audit, rác -> rỗng (actor/target giữ nguyên quyết định
 *    audit danh tính dot-2764).
 *
 * X-23 giữ PARTIAL, không tự promote; residual must-change 403 +
 * login/logout/notice thành công/thất bại ngoài disjoint như
 * dot-2892 ghi. Live-check sau merge: POST cross-origin + POST
 * không cookie (invalid, 0 ghi DB) thấy csrf_audit/write_audit
 * có ip hợp lệ, pathname template, counts DB không đổi.
 */

const ORIGIN = 'http://127.0.0.1:3533';

function auditLines(spy: ReturnType<typeof vi.spyOn>) {
  return spy.mock.calls.map((c) => JSON.parse(String(c[0])));
}

afterEach(() => vi.restoreAllMocks());

describe('dot2899 X-23 csrf_audit có IP nguồn + method/reason sạch', () => {
  it('POST cross-origin qua middleware -> 403 csrf_audit kèm ip hop đầu hợp lệ', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const res = middleware(
      new NextRequest(`${ORIGIN}/api/base`, {
        method: 'POST',
        headers: {
          host: '127.0.0.1:3533',
          origin: 'http://evil.example',
          'x-forwarded-for': '203.0.113.9, 10.0.0.1',
        },
      }),
    );
    expect(res.status).toBe(403);
    const lines = auditLines(spy);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      type: 'csrf_audit',
      method: 'POST',
      pathname: '/api/base',
      ip: '203.0.113.9',
    });
    expect(String(spy.mock.calls[0][0])).not.toContain('evil.example');
  });

  it('method/reason chứa U+2028/control không sống trong dòng csrf_audit', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditCsrfForbidden('PO\u2028ST\n', '/api/base', 'origin\u2029-mismatch');
    const raw = String(spy.mock.calls[0][0]);
    expect(raw).not.toContain('\u2028');
    expect(raw).not.toContain('\u2029');
    const line = JSON.parse(raw);
    expect(line.method).not.toContain('\u2028');
    expect(line.reason).not.toContain('\u2029');
  });
});

describe('dot2899 X-23 IP audit validate chặt + fallback x-real-ip', () => {
  it.each([
    '999.999.999.999',
    '01.2.3.4',
    '::::',
    'deadbeef',
    '1:2:3:4:5:6:7:8:9',
    '12345::',
    '::ffff:999.1.1.1',
  ])('XFF rác %s không vào trường ip write_audit', (bad) => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditWriteDenied401(
      'POST',
      '/api/base',
      new Headers({ 'x-forwarded-for': bad }),
    );
    expect(auditLines(spy)[0].ip).toBe('');
    expect(isIP(bad)).toBe(0);
  });

  it.each(['203.0.113.7', '2001:db8::1', '::1', '::ffff:192.0.2.1', 'fe80::1'])(
    'IP hợp lệ %s giữ nguyên trong write_audit',
    (good) => {
      const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
      auditWriteDenied401(
        'POST',
        '/api/base',
        new Headers({ 'x-forwarded-for': good }),
      );
      expect(auditLines(spy)[0].ip).toBe(good);
      expect(isIP(good)).not.toBe(0);
    },
  );

  it('XFF rác thì fallback x-real-ip hợp lệ như resolveWebClientIp', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditWriteDenied401(
      'POST',
      '/api/base',
      new Headers({
        'x-forwarded-for': 'not-an-ip',
        'x-real-ip': '198.51.100.4',
      }),
    );
    expect(auditLines(spy)[0].ip).toBe('198.51.100.4');
  });

  it('authz_audit ip rác -> rỗng, ip hợp lệ giữ nguyên', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditAuthzEvent({
      action: 'Role_DeleteForm',
      outcome: 'denied_403',
      actorAccount: 'ZZFAKE',
      ip: '999.1.1.1 evil',
    });
    auditAuthzEvent({
      action: 'Role_DeleteForm',
      outcome: 'denied_403',
      actorAccount: 'ZZFAKE',
      ip: '2001:db8::2',
    });
    const lines = auditLines(spy);
    expect(lines[0].ip).toBe('');
    expect(lines[1].ip).toBe('2001:db8::2');
  });
});

describe('dot2899 X-23 pathname audit không echo PII/secret', () => {
  it('segment động [account]/[sfxmCode]/[ypCode] -> template', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditWriteDenied401('POST', '/api/nguoi-dung/zzfake-account-1', new Headers());
    auditWriteDenied401('POST', '/api/danh-muc/thu-phi/SFXM123', new Headers());
    auditWriteDenied401('POST', '/api/danh-muc/thuoc/YP456', new Headers());
    const lines = auditLines(spy);
    expect(lines[0].pathname).toBe('/api/nguoi-dung/[account]');
    expect(lines[1].pathname).toBe('/api/danh-muc/thu-phi/[sfxmCode]');
    expect(lines[2].pathname).toBe('/api/danh-muc/thuoc/[ypCode]');
    expect(JSON.stringify(lines)).not.toContain('zzfake-account-1');
  });

  it('segment CCCD/SĐT/email/JWT/token dài -> [redacted], route tĩnh giữ nguyên', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditCsrfForbidden('POST', '/api/base/012345678901', 'origin-mismatch');
    auditCsrfForbidden('POST', '/api/base/0901234567', 'origin-mismatch');
    auditCsrfForbidden(
      'POST',
      '/api/base/eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturepart',
      'origin-mismatch',
    );
    auditCsrfForbidden(
      'POST',
      '/api/base/a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
      'origin-mismatch',
    );
    auditCsrfForbidden('POST', '/api/doi-mat-khau', 'origin-mismatch');
    const lines = auditLines(spy);
    expect(lines[0].pathname).toBe('/api/base/[redacted]');
    expect(lines[1].pathname).toBe('/api/base/[redacted]');
    expect(lines[2].pathname).toBe('/api/base/[redacted]');
    expect(lines[3].pathname).toBe('/api/base/[redacted]');
    expect(lines[4].pathname).toBe('/api/doi-mat-khau');
  });
});
