import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS, sanitizeBasePayload } from '@/lib/base-actions';
import { buildBaseEnvelope } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * dot-523 — khóa hành vi sửa production BFF Base Web theo 5 CARRY dot-517:
 * (1) allowlist prototype bypass, (2) sanitize mảng lồng mảng, (3) __proto__,
 * (4) envelope case-variant, (5) session trước parse body.
 * Upstream callBase mock hoàn toàn — không gọi external/BHYT, không probe.
 */
const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-1',
} as Parameters<typeof createSession>[0];

function authedGet(action: string): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(
    `http://127.0.0.1:3538/api/base?action=${encodeURIComponent(action)}`,
    { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
  );
}

function authedPost(body: Record<string, unknown>): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3538/api/base', {
    method: 'POST',
    headers: { cookie: `${SESSION_COOKIE}=${id}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
});

describe('dot523 CARRY1 allowlist prototype bypass', () => {
  const protoActions = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__'];

  it('GET action kế thừa Object.prototype → 403, upstream không bị gọi', async () => {
    for (const action of protoActions) {
      const res = await baseBffGet(authedGet(action));
      expect(res.status, action).toBe(403);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('POST action kế thừa Object.prototype → 403, upstream không bị gọi', async () => {
    for (const action of protoActions) {
      const res = await baseBffPost(authedPost({ action }));
      expect(res.status, action).toBe(403);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('action hợp lệ vẫn qua, kind đúng; nội dung allowlist 79/46 (vòng 17 S3 gỡ DeleteForm nhập/xuất ngoài gốc)', async () => {
    const res = await baseBffGet(authedGet('SysNation_GetGridJson'));
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledWith(
      'SysNation_GetGridJson',
      expect.any(Object),
      { identity: { userCode: '000000', userName: 'Quản trị' }, organizeId: 'org-1' },
      'paged',
    );
    // dot-2055: 77→78 do dot-2025 thêm Role_GetRoleList (đọc vai trò chi
    // tiết người dùng, caller thật UserDetailClient; dot517 đã cập nhật
    // 78/47 ở dot-2051, file này sót). dot-3355: 78→79 do thêm
    // ClientsData_GetClientsDataJson (caller ClientsDataPanel). Ghi vẫn 47.
    expect(BASE_READ_ACTIONS['Role_GetRoleList']).toBe('rows');
    expect(Object.keys(BASE_READ_ACTIONS)).toHaveLength(79);
    expect(Object.keys(BASE_WRITE_ACTIONS)).toHaveLength(46);
  });
});

describe('dot523 CARRY2+3 sanitize đệ quy + __proto__', () => {
  it('mảng lồng mảng mọi cấp bỏ identity, giữ nghiệp vụ + scalar lồng nhau', () => {
    const out = sanitizeBasePayload({
      items: [[{ TOKEN: 'x', OrganizeId: 'org-khac', creatorcode: 'hacker', px: 1 }]],
      deep: [[[{ UserCode: 'hacker', name: 'A' }]], ['giữ', 2, null, [true]]],
      entity: { rows: [[{ orgScope: '*', zt: '1' }]] },
    });
    expect(out).toEqual({
      items: [[{ px: 1 }]],
      deep: [[[{ name: 'A' }]], ['giữ', 2, null, [true]]],
      entity: { rows: [[{ zt: '1' }]] },
    });
  });

  it('payload __proto__ mọi cấp không đổi prototype kết quả, không pollute toàn cục', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted523":1},"keyword":"gạc",'
      + '"entity":{"__proto__":{"polluted523":2},"name":"A"},'
      + '"items":[[{"__proto__":{"polluted523":3},"px":1}]]}',
    ) as Record<string, unknown>;
    const out = sanitizeBasePayload(payload);
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    expect(Object.hasOwn(out, '__proto__')).toBe(false);
    expect(out).toEqual({ keyword: 'gạc', entity: { name: 'A' }, items: [[{ px: 1 }]] });
    expect(({} as Record<string, unknown>).polluted523).toBeUndefined();
    expect((Object.prototype as Record<string, unknown>).polluted523).toBeUndefined();
  });

  it('dispatch POST: identity trong mảng lồng không lên upstream', async () => {
    const res = await baseBffPost(authedPost({
      action: 'SysNation_SubmitForm',
      items: [[{ TOKEN: 'x', OrganizeId: 'org-khac', px: 1 }]],
    }));
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledWith(
      'SysNation_SubmitForm',
      { items: [[{ px: 1 }]] },
      expect.any(Object),
      'ack',
    );
  });
});

describe('dot523 CARRY4 buildBaseEnvelope strip case-variant', () => {
  it('bỏ organizeid/TOKEN/UserCode/appid/timestamp/tokentype/username cạnh canonical', () => {
    const env = buildBaseEnvelope(
      {
        keyword: 'gạc',
        organizeid: 'org-khac',
        TOKEN: 'x',
        UserCode: 'hacker',
        appid: 'His.Khac',
        timestamp: '2000-01-01T00:00:00',
        tokentype: 'khac',
        username: 'hacker',
        entity: { Name: 'A' },
      },
      'tok',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      // dot-2055: instant UTC tường minh — dot-2050 formatBaseTimestamp quy
      // về giờ tường Asia/Ho_Chi_Minh (15:00Z = 22:00 ICT); dựng Date local
      // làm test phụ thuộc TZ máy chạy (UTC ra 2026-12-16T05:00:00).
      new Date(Date.UTC(2026, 11, 15, 15, 0, 0)),
    );
    expect(env).toEqual({
      keyword: 'gạc',
      entity: { Name: 'A' },
      OrganizeId: 'org-1',
      Token: 'tok',
      TokenType: 'base.api',
      Timestamp: '2026-12-15T22:00:00',
      userCode: '000000',
      userName: 'Quản trị',
    });
  });
});

describe('dot523 CARRY5 baseBffPost kiểm session trước parse', () => {
  // Vòng 52 S1: vòng 47 S4 đọc body qua readJsonBody (headers +
  // stream có trần byte) thay req.json(); mock cũ thiếu headers
  // nên đỏ stale TypeError thay vì kiểm tra hợp đồng 401/400.
  const bodyReq = (cookies: unknown, text: string) =>
    ({
      cookies,
      headers: new Headers(),
      body: new Response(text).body,
    }) as unknown as NextRequest;

  it('unauth → 401 và body không được đọc', async () => {
    const json = vi.fn(async () => { throw new Error('body hỏng'); });
    const req = {
      cookies: { get: () => undefined },
      headers: new Headers(),
      body: new Response('body hỏng').body,
      json,
    } as unknown as NextRequest;
    const res = await baseBffPost(req);
    expect(res.status).toBe(401);
    expect(json).not.toHaveBeenCalled();
    expect((req as unknown as { body: ReadableStream }).body.locked).toBe(false);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('authed body hỏng → 400; body không phải object → 400', async () => {
    const { id } = createSession(operator);
    const cookies = { get: () => ({ value: id }) };
    expect((await baseBffPost(bodyReq(cookies, 'body hỏng'))).status).toBe(400);
    expect((await baseBffPost(bodyReq(cookies, '[1,2]'))).status).toBe(400);
    expect(mockCallBase).not.toHaveBeenCalled();
  });
});
