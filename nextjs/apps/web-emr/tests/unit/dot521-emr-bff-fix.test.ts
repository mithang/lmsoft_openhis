import type { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { SESSION_COOKIE } from '@/lib/cookies';
import { buildEmrEnvelope } from '@/lib/emr-api';
import {
  emrAction, emrBffGet, emrBffPost, emrDocData, emrEntity, emrEntityList,
} from '@/lib/emr-bff';
import { sanitizeEmrValue } from '@/lib/emr-sanitize';
import { createSession, destroySession } from '@/lib/session';
import { resolveVendorSort } from '@/lib/users';

/**
 * dot-521 — khóa hành vi sửa 4 CARRY dot-514 (prototype dispatch/sort,
 * sanitize đệ quy identity/envelope, case-variant envelope). Stub cục bộ,
 * không gọi upstream/external, không chạm template content.
 */

const OPERATOR = {
  userId: 'u-1', userCode: '000000', userName: 'Admin', rygh: 'ry-1',
  departmentCode: 'K01', staffId: 'st-1', topOrganizeId: 'org-top', organizeId: 'org-1',
};

function mockReq(opts: { sessionId?: string; url?: string; body?: unknown } = {}): NextRequest {
  return {
    cookies: {
      get: (name: string) =>
        name === SESSION_COOKIE && opts.sessionId ? { value: opts.sessionId } : undefined,
    },
    nextUrl: new URL(opts.url ?? 'http://127.0.0.1/api/emr/x'),
    json: async () => opts.body,
  } as unknown as NextRequest;
}

const PROTOTYPE_NAMES = [
  'constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf', 'isPrototypeOf',
];

describe('dot521 (1) dispatch prototype action → 403', () => {
  it('GET+POST action prototype/lạ đều 403, run không gọi; action hợp lệ vẫn 200', async () => {
    const run = vi.fn(async () => 1);
    const get = emrBffGet({ tree: emrAction(z.object({}), run) });
    const post = emrBffPost({ submit: emrAction(z.object({}), run) });
    const { id } = createSession(OPERATOR);
    try {
      for (const bad of [...PROTOTYPE_NAMES, 'khong-co', 'Tree', '']) {
        const g = await get(mockReq({
          sessionId: id, url: `http://127.0.0.1/x?action=${encodeURIComponent(bad)}`,
        }));
        expect(g.status, `GET action=${bad}`).toBe(403);
        const p = await post(mockReq({ sessionId: id, body: { action: bad } }));
        expect(p.status, `POST action=${bad}`).toBe(403);
      }
      expect(run).not.toHaveBeenCalled();
      const okGet = await get(mockReq({ sessionId: id, url: 'http://127.0.0.1/x?action=tree' }));
      expect(okGet.status).toBe(200);
      const okPost = await post(mockReq({ sessionId: id, body: { action: 'submit' } }));
      expect(okPost.status).toBe(200);
      expect(run).toHaveBeenCalledTimes(2);
    } finally {
      destroySession(id);
    }
  });

  it('chưa login + action prototype vẫn 401 trước (không đổi thứ tự guard)', async () => {
    const get = emrBffGet({ tree: emrAction(z.object({}), async () => 1) });
    const res = await get(mockReq({ url: 'http://127.0.0.1/x?action=constructor' }));
    expect(res.status).toBe(401);
  });
});

describe('dot521 (2) resolveVendorSort prototype → fallback Account', () => {
  it('sort hợp lệ giữ mapping, prototype/lạ/rỗng/null/undefined fallback Account', () => {
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('gh')).toBe('gh');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
    for (const bad of [...PROTOTYPE_NAMES, 'khong-co', '', 'ACCOUNT', ' account']) {
      expect(resolveVendorSort(bad), `sort=${bad}`).toBe('Account');
    }
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });
});

describe('dot521 (3) sanitize đệ quy identity/envelope', () => {
  it('emrEntity strip lồng object/mảng-lồng-mảng, mọi biến thể hoa-thường, giữ field nghiệp vụ', () => {
    const parsed = emrEntity.parse({
      zyh: '01000',
      OrganizeId: 'evil-org',
      userCode: 'evil',
      nested: { Token: 'evil', keep: 'v1', deep: [{ USERNAME: 'evil', bah: 'b1' }] },
      list: [[{ AppId: 'evil', staffId: 'evil', px: 2 }]],
      dept: { deptCode: 'evil', deptName: 'evil', rygh: 'evil', TokenType: 'evil', Timestamp: 'evil' },
    });
    expect(parsed).toEqual({
      zyh: '01000',
      nested: { keep: 'v1', deep: [{ bah: 'b1' }] },
      list: [[{ px: 2 }]],
      dept: {},
    });
    expect(JSON.stringify(parsed)).not.toContain('evil');
  });

  it('emrEntityList + emrDocData strip đệ quy; docData mặc định []', () => {
    expect(emrEntityList.parse([
      { bah: 'b1', staffId: 'evil', deep: [[{ AppId: 'evil', keep: 1 }]] },
      { bah: 'b2', ORGANIZEID: 'evil-org' },
    ])).toEqual([
      { bah: 'b1', deep: [[{ keep: 1 }]] },
      { bah: 'b2' },
    ]);
    expect(emrDocData.parse([[{ rygh: 'evil', Timestamp: 'evil', k: 'v' }], 'plain', 3]))
      .toEqual([[{ k: 'v' }], 'plain', 3]);
    expect(emrDocData.parse(undefined)).toEqual([]);
    expect(emrEntity.safeParse([1, 2]).success).toBe(false);
  });

  it('qua dispatch POST: captured input không còn identity/envelope lồng nhau', async () => {
    let captured: unknown;
    const post = emrBffPost({
      submit: emrAction(
        z.object({ entity: emrEntity, list: emrEntityList, docData: emrDocData }),
        async (input) => {
          captured = input;
          return 1;
        },
      ),
    });
    const { id } = createSession(OPERATOR);
    try {
      const res = await post(mockReq({
        sessionId: id,
        body: {
          action: 'submit',
          entity: { zyh: '01000', OrganizeId: 'evil-org', userCode: 'evil', nested: { Token: 'evil' } },
          list: [{ bah: 'b1', staffId: 'evil', deep: [[{ AppId: 'evil' }]] }],
          docData: [[{ rygh: 'evil', Timestamp: 'evil' }]],
        },
      }));
      expect(res.status).toBe(200);
      const text = JSON.stringify(captured);
      expect(text).not.toContain('evil');
      expect(text).toContain('01000');
    } finally {
      destroySession(id);
    }
  });

  it('sanitizeEmrValue bỏ __proto__/constructor/prototype lồng nhau, không pollute', () => {
    const raw = JSON.parse(
      '{"a":{"__proto__":{"polluted":1},"constructor":{"x":1},"keep":2},"b":[[{"prototype":1,"keep":3}]]}',
    ) as unknown;
    expect(sanitizeEmrValue(raw)).toEqual({ a: { keep: 2 }, b: [[{ keep: 3 }]] });
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    expect(sanitizeEmrValue('plain')).toBe('plain');
    expect(sanitizeEmrValue(null)).toBeNull();
  });
});

describe('dot521 (4) buildEmrEnvelope strip case-variant cạnh canonical', () => {
  const identity = {
    userCode: '000000', rygh: 'ry-1', userName: 'Admin',
    deptCode: 'K01', deptName: 'Khoa', staffId: 'st-1',
  };

  it('USERCODE/organizeid/token/appid và biến thể khác không sống sót, chỉ 1 khóa mỗi tên', () => {
    const env = buildEmrEnvelope(
      {
        zyh: '01000', USERCODE: 'evil', organizeid: 'evil-org', token: 'evil-token',
        APPID: 'evil-app', UserName: 'evil', DEPTCODE: 'evil', staffid: 'evil',
        rygh: 'evil', tokentype: 'evil', TIMESTAMP: 'evil',
        nested: { token: 'evil-nested', keep: 'v' },
      },
      'svc-token', identity, 'org-top', new Date(2026, 11, 19, 16, 30, 0),
    );
    const keys = Object.keys(env).map((k) => k.toLowerCase());
    for (const k of [
      'usercode', 'organizeid', 'token', 'appid', 'username', 'deptcode',
      'staffid', 'rygh', 'tokentype', 'timestamp',
    ]) {
      expect(keys.filter((x) => x === k), `chỉ 1 khóa ${k}`).toHaveLength(1);
    }
    expect(JSON.stringify(env)).not.toContain('evil');
    expect(env['userCode']).toBe('000000');
    expect(env['OrganizeId']).toBe('org-top');
    expect(env['Token']).toBe('svc-token');
    expect(env['AppId']).toBe('His.NextJS');
    expect(env['zyh']).toBe('01000');
    expect(env['nested']).toEqual({ keep: 'v' });
  });

  it('payload sạch giữ nguyên field nghiệp vụ + envelope canonical đầy đủ', () => {
    const env = buildEmrEnvelope({ zyh: '01000', px: 1 }, 'tok-1', identity, 'org-1');
    expect(env).toMatchObject({
      zyh: '01000', px: 1, AppId: 'His.NextJS', OrganizeId: 'org-1',
      Token: 'tok-1', TokenType: 'EMR', userCode: '000000', staffId: 'st-1',
    });
    expect(typeof env['Timestamp']).toBe('string');
  });
});
