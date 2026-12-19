import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { HERP_FORBIDDEN_FIELDS, sanitizeHerpPayload } from '@/lib/herp-actions';
import { herpBffGet, herpBffPost } from '@/lib/herp-bff';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { resolveVendorSort, USER_SORT_FIELDS } from '@/lib/users';

/**
 * dot-520 — khóa 3 sửa production BFF Herp theo carry dot-511:
 * (1) allowlist prototype bypass: action constructor/toString/__proto__…
 *     phải 403, không tới callHerp upstream;
 * (2) sanitize đệ quy mảng lồng mảng + strip topOrganizeId mọi biến thể;
 * (3) resolveVendorSort('constructor') fallback Account.
 * callHerp mock — không gọi external/DB; session thật qua createSession.
 */

const mockCallHerp = vi.hoisted(() => vi.fn());
vi.mock('@/lib/herp-api', () => ({
  callHerp: mockCallHerp,
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    userName: op.userName ?? '',
    deptCode: '',
    deptName: '',
    warehouseId: '',
  }),
}));

const operator = {
  userId: 'user-dot520',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-session',
};

function authedGet(action: string): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(
    `http://127.0.0.1:3536/api/herp?action=${encodeURIComponent(action)}`,
    { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
  );
}

function authedPost(body: Record<string, unknown>): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3536/api/herp', {
    method: 'POST',
    headers: {
      cookie: `${SESSION_COOKIE}=${id}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

const PROTOTYPE_NAMES = [
  'constructor',
  'toString',
  'toLocaleString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  '__proto__',
  '__defineGetter__',
  '__lookupGetter__',
];

describe('dot520 (1) allowlist không bị bypass qua thuộc tính kế thừa', () => {
  beforeEach(() => {
    mockCallHerp.mockReset();
    mockCallHerp.mockResolvedValue([]);
  });

  it('GET action tên prototype → 403, callHerp không được gọi', async () => {
    for (const action of PROTOTYPE_NAMES) {
      const res = await herpBffGet(authedGet(action));
      expect(res.status, `GET action=${action}`).toBe(403);
    }
    expect(mockCallHerp).not.toHaveBeenCalled();
  });

  it('POST action tên prototype → 403, callHerp không được gọi', async () => {
    for (const action of PROTOTYPE_NAMES) {
      const res = await herpBffPost(authedPost({ action }));
      expect(res.status, `POST action=${action}`).toBe(403);
    }
    expect(mockCallHerp).not.toHaveBeenCalled();
  });

  it('action lạ/rỗng vẫn 403; action hợp lệ đọc/ghi vẫn qua đúng kind', async () => {
    expect((await herpBffGet(authedGet('KhongCoActionNay'))).status).toBe(403);
    expect((await herpBffGet(authedGet(''))).status).toBe(403);
    expect(mockCallHerp).not.toHaveBeenCalled();

    const read = await herpBffGet(authedGet('ProductList'));
    expect(read.status).toBe(200);
    expect(mockCallHerp).toHaveBeenLastCalledWith(
      'ProductList',
      expect.anything(),
      expect.anything(),
      'paged',
    );

    const write = await herpBffPost(authedPost({ action: 'ProductSubmit', name: 'x' }));
    expect(write.status).toBe(200);
    expect(mockCallHerp).toHaveBeenLastCalledWith(
      'ProductSubmit',
      { name: 'x' },
      expect.anything(),
      'ack',
    );
  });
});

describe('dot520 (2) sanitize đệ quy mảng lồng mảng + strip topOrganizeId', () => {
  it('bỏ identity trong [[{...}]] và sâu hơn, giữ trường nghiệp vụ + primitive', () => {
    const out = sanitizeHerpPayload({
      items: [[{ OrganizeId: 'org-khac', TopOrganizeId: 'top-khac', name: 'a', qty: 1 }]],
      deep: [[[{ USERCODE: 'hacker', token: 't', code: 'b' }]], 'chuoi', 3, null, true],
      entity: { items: [[{ deptCode: 'K01', staffId: 's1', name: 'c' }]] },
    });
    expect(out).toEqual({
      items: [[{ name: 'a', qty: 1 }]],
      deep: [[[{ code: 'b' }]], 'chuoi', 3, null, true],
      entity: { items: [[{ name: 'c' }]] },
    });
  });

  it('strip topOrganizeId mọi biến thể hoa-thường ở mọi cấp', () => {
    expect(HERP_FORBIDDEN_FIELDS.has('toporganizeid')).toBe(true);
    const out = sanitizeHerpPayload({
      topOrganizeId: 'x',
      TOPORGANIZEID: 'y',
      TopOrganizeID: 'z',
      entity: { tOpOrGaNiZeId: 'w', name: 'giu' },
      items: [{ TopOrganizeId: 'v', name: 'giu2' }],
      keyword: 'gac',
    });
    expect(out).toEqual({
      entity: { name: 'giu' },
      items: [{ name: 'giu2' }],
      keyword: 'gac',
    });
  });

  it('mảng lồng vượt 1000 phần tử vẫn bị chặn như mảng cấp 1', () => {
    expect(() =>
      sanitizeHerpPayload({ items: [Array.from({ length: 1001 }, () => ({ name: 'x' }))] }),
    ).toThrow(/quá nhiều phần tử/);
  });

  it('qua dispatch POST: payload tới callHerp đã strip mảng lồng + topOrganizeId', async () => {
    mockCallHerp.mockReset();
    mockCallHerp.mockResolvedValue({ ok: true });
    const res = await herpBffPost(
      authedPost({
        action: 'ProductSubmit',
        topOrganizeId: 'top-khac',
        items: [[{ OrganizeId: 'org-khac', name: 'a' }]],
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallHerp).toHaveBeenCalledWith(
      'ProductSubmit',
      { items: [[{ name: 'a' }]] },
      expect.anything(),
      'ack',
    );
  });
});

describe('dot520 (3) resolveVendorSort fallback với tên prototype', () => {
  it('sort constructor/toString/__proto__… → Account (chuỗi, không phải hàm kế thừa)', () => {
    for (const sort of PROTOTYPE_NAMES) {
      expect(resolveVendorSort(sort), `sort=${sort}`).toBe('Account');
      expect(typeof resolveVendorSort(sort)).toBe('string');
    }
  });

  it('key hợp lệ giữ nguyên map; null/undefined/rỗng/lạ → Account', () => {
    for (const [key, vendor] of Object.entries(USER_SORT_FIELDS)) {
      expect(resolveVendorSort(key)).toBe(vendor);
    }
    expect(resolveVendorSort(null)).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
    expect(resolveVendorSort('')).toBe('Account');
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
  });
});
