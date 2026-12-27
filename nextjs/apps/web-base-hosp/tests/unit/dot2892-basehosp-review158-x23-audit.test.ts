import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { middleware } from '@/middleware';
import { SESSION_COOKIE } from '@/lib/cookies';
import { auditAuthzEvent } from '@/lib/authz-audit';
import { auditCsrfForbidden } from '@/lib/csrf';

/**
 * dot-2892 review158 slice6 X-23 audit coverage write actions
 * (Planning -> Review senior tự approve -> Development ->
 * Testing -> Review -> Publishing parent):
 *
 * Kiểm kê bề mặt ghi: POST /api/base (100 write action, authz
 * audit 20 nhạy cảm + User_SubmitRevisePassword trong base-bff),
 * POST ngoài base: auth/login, auth/logout, doi-mat-khau,
 * hosp/notice, thong-bao. Lớp chặn ở middleware: CSRF 403 đã
 * audit csrf_audit (dot-2869), nhưng 401 thiếu cả hai cookie
 * thì IM LẶNG — probe ghi không phiên (kể cả action nhạy cảm
 * /api/base) bị chặn ở middleware trước khi tới base-bff nên
 * audit denied_401 dot-2771 không bao giờ chạy cho case không
 * cookie; doi-mat-khau/notice/thong-bao cũng không vết.
 * Fix trong disjoint slice (middleware + audit lib): ghi bị
 * middleware chặn 401 để 1 dòng write_audit JSON (method/
 * pathname đã làm sạch/IP hop đầu hợp lệ, không echo
 * Origin/cookie), đọc GET không audit tránh nhiễu, CSRF 403
 * giữ đúng 1 dòng csrf_audit không trùng.
 *
 * Cùng lớp log-injection: authz-audit clean() dùng
 * isHiddenIdentityCodePoint chưa gồm U+2028/U+2029 (csrf audit
 * đã gỡ dot-2886) — actor/target chứa separator sống nguyên
 * trong dòng JSON stdout, parser tách dòng giả mạo được.
 * auditCsrfForbidden cắt pathname 200 đơn vị UTF-16 cắt đôi
 * surrogate pair ở biên.
 *
 * Residual ngoài disjoint (không sửa ở slice này, parent giao
 * slice chủ file): mustChangeForbidden 403 im lặng ở 31 route
 * + action không nhạy cảm trong base-bff (chỉ action nhạy cảm
 * audit denied_403 chung), login/logout/doi-mat-khau/notice/
 * thong-bao thành công/thất bại chưa audit, write action
 * không nhạy cảm qua /api/base chưa audit theo kết quả.
 * X-23 giữ PARTIAL, không tự promote.
 */

const ORIGIN = 'http://127.0.0.1:3533';

function req(
  path: string,
  init: { method?: string; cookie?: string; origin?: string } = {},
) {
  const headers: Record<string, string> = {
    host: '127.0.0.1:3533',
    origin: init.origin ?? ORIGIN,
    'x-forwarded-for': '203.0.113.7, 10.0.0.1',
  };
  if (init.cookie) headers.cookie = init.cookie;
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'POST',
    headers,
  });
}

function auditLines(spy: ReturnType<typeof vi.spyOn>) {
  return spy.mock.calls.map((c) => JSON.parse(String(c[0])));
}

afterEach(() => vi.restoreAllMocks());

describe('dot2892 X-23 middleware audit ghi bị chặn 401 không cookie', () => {
  it.each(['/api/base', '/api/doi-mat-khau', '/api/thong-bao', '/api/hosp/notice'])(
    'POST %s không cookie -> 401 + đúng 1 dòng write_audit',
    (path) => {
      const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
      const res = middleware(req(path));
      expect(res.status).toBe(401);
      const lines = auditLines(spy);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        type: 'write_audit',
        outcome: 'denied_401_no_cookie',
        method: 'POST',
        pathname: path,
        ip: '203.0.113.7',
      });
      expect(lines[0]).not.toHaveProperty('cookie');
      expect(lines[0]).not.toHaveProperty('origin');
    },
  );

  it('GET /api/base không cookie -> 401 không audit (đọc, tránh nhiễu)', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    expect(middleware(req('/api/base', { method: 'GET' })).status).toBe(401);
    expect(spy).not.toHaveBeenCalled();
  });

  it('POST có cookie session -> qua middleware, không audit chặn', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const res = middleware(req('/api/base', { cookie: `${SESSION_COOKIE}=abc` }));
    expect(res.status).toBe(200);
    expect(spy).not.toHaveBeenCalled();
  });

  it('POST cross-origin không cookie -> 403 đúng 1 dòng csrf_audit, không trùng write_audit', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const res = middleware(req('/api/base', { origin: 'http://evil.example' }));
    expect(res.status).toBe(403);
    const lines = auditLines(spy);
    expect(lines).toHaveLength(1);
    expect(lines[0].type).toBe('csrf_audit');
  });

  it('pathname chứa U+2028/U+2029/control không sống trong dòng write_audit', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    middleware(req('/api/base%0Aevil%E2%80%A8x'));
    const raw = String(spy.mock.calls[0][0]);
    expect(raw).not.toContain('\u2028');
    expect(raw).not.toContain('\n');
    expect(JSON.parse(raw).type).toBe('write_audit');
  });
});

describe('dot2892 X-23 audit lib log-injection còn sót', () => {
  it('authz-audit gỡ U+2028/U+2029 khỏi actor/target', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditAuthzEvent({
      action: 'Role_DeleteForm',
      outcome: 'denied_403',
      actorAccount: 'ZZ\u2028FAKE\u2029x',
      targetUserId: 'T\u2028Y',
      ip: '203.0.113.7',
    });
    const raw = String(spy.mock.calls[0][0]);
    expect(raw).not.toContain('\u2028');
    expect(raw).not.toContain('\u2029');
    const line = JSON.parse(raw);
    expect(line.actorAccount).toBe('ZZFAKEx');
    expect(line.targetUserId).toBe('TY');
  });

  it('csrf audit cắt pathname theo code point, không lone surrogate ở biên 200', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditCsrfForbidden('POST', `/${'a'.repeat(198)}\u{1f600}tail`, 'origin-mismatch');
    const line = JSON.parse(String(spy.mock.calls[0][0]));
    expect([...line.pathname]).toHaveLength(200);
    expect(line.pathname.endsWith('\u{1f600}')).toBe(true);
  });
});
