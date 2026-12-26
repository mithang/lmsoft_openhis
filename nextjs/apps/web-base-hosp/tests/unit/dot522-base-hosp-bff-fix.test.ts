import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * dot-522 — khóa 2 sửa production BFF Base HOSP theo carry dot-516:
 * (C1) allowlist prototype bypass: action constructor/toString/__proto__…
 *      phải 403, không tới callBase upstream;
 * (C2) sanitize đệ quy mảng lồng mảng [[{organizeId}]] mọi cấp.
 * callBase mock — không gọi external/DB; session thật qua createSession.
 * CHƯA CHẠY theo cổng tài nguyên đóng — queued verifier.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', () => ({
  callBase: mockCallBase,
  identityFromOperator: (op: { userCode?: string; userName?: string }) => ({
    userCode: op.userCode ?? '',
    userName: op.userName ?? '',
  }),
}));

const operator = {
  userId: 'user-dot522',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-session',
  // dot-2764: action nhạy cảm gate admin bộ ba.
  isAdministrator: true,
};

function authedGet(action: string): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(
    `http://127.0.0.1:3533/api/base?action=${encodeURIComponent(action)}`,
    { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
  );
}

function authedPost(body: Record<string, unknown>): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3533/api/base', {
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

describe('dot522 C1 allowlist không bị bypass qua thuộc tính kế thừa', () => {
  beforeEach(() => {
    mockCallBase.mockReset();
    mockCallBase.mockResolvedValue([]);
  });

  it('GET action tên prototype -> 403, callBase không được gọi', async () => {
    for (const action of PROTOTYPE_NAMES) {
      const res = await baseBffGet(authedGet(action));
      expect(res.status, `GET action=${action}`).toBe(403);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('POST action tên prototype -> 403, callBase không được gọi', async () => {
    for (const action of PROTOTYPE_NAMES) {
      const res = await baseBffPost(authedPost({ action }));
      expect(res.status, `POST action=${action}`).toBe(403);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('chưa login + action prototype -> 401 (guard session vẫn đứng trước)', async () => {
    const res = await baseBffGet(
      new NextRequest('http://127.0.0.1:3533/api/base?action=constructor'),
    );
    expect(res.status).toBe(401);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('action hợp lệ READ/WRITE vẫn qua dispatch tới callBase', async () => {
    const getRes = await baseBffGet(authedGet('Organize_GetGridJson'));
    expect(getRes.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase.mock.calls[0][0]).toBe('Organize_GetGridJson');
    expect(mockCallBase.mock.calls[0][3]).toBe('paged');

    mockCallBase.mockClear();
    const postRes = await baseBffPost(
      authedPost({ action: 'Organize_SubmitForm', entity: {
          ParentId: 'org-top',
          Name: 'Khoa A',
          Code: 'KA',
          CategoryCode: 'BV',
          TelePhone: '0900000000',
          Address: 'Dia chi',
        } }),
    );
    expect(postRes.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase.mock.calls[0][0]).toBe('Organize_SubmitForm');
    expect(mockCallBase.mock.calls[0][3]).toBe('ack');
  });
});

describe('dot522 C2 sanitize đệ quy mảng lồng mảng', () => {
  it('bỏ trường cấm trong [[{organizeId}]] và sâu hơn, giữ trường nghiệp vụ', () => {
    const out = sanitizeBasePayload({
      items: [[{ organizeId: 'org-khac', px: 1 }]],
      deep: [[[{ ORGANIZEID: 'org-khac', TopOrganizeId: 'org-khac', UserCode: 'hacker', ten: 'x' }]]],
      mixed: [{ token: 'x', px: 2 }, [[{ RYGH: '999999', px: 3 }]], 'chuoi', 4, true, null, []],
      entity: { list: [[{ creatorcode: 'hacker', yfmc: 'Uống' }]] },
    });
    expect(out).toEqual({
      items: [[{ px: 1 }]],
      deep: [[[{ ten: 'x' }]]],
      mixed: [{ px: 2 }, [[{ px: 3 }]], 'chuoi', 4, true, null, []],
      entity: { list: [[{ yfmc: 'Uống' }]] },
    });
  });

  it('giới hạn 1000 phần tử áp cho từng cấp mảng lồng', () => {
    expect(() =>
      sanitizeBasePayload({ items: [Array.from({ length: 1001 }, () => 1)] }),
    ).toThrow(/quá nhiều phần tử/);
    expect(() =>
      sanitizeBasePayload({ items: Array.from({ length: 1001 }, () => []) }),
    ).toThrow(/quá nhiều phần tử/);
  });

  it('__proto__ lồng trong mảng con không ô nhiễm Object.prototype', () => {
    const payload = JSON.parse(
      '{"items":[[{"__proto__":{"pollutedDot522":1},"px":1}]]}',
    ) as Record<string, unknown>;
    const out = sanitizeBasePayload(payload);
    expect(({} as Record<string, unknown>).pollutedDot522).toBeUndefined();
    expect(JSON.stringify(out)).not.toContain('pollutedDot522');
  });

  it('dispatch POST: payload mảng lồng đã sanitize trước khi tới callBase', async () => {
    mockCallBase.mockReset();
    mockCallBase.mockResolvedValue({ message: 'ok' });
    const res = await baseBffPost(
      authedPost({
        action: 'Organize_SubmitForm',
        entity: {
          ParentId: 'org-top',
          Name: 'Khoa A',
          Code: 'KA',
          CategoryCode: 'BV',
          TelePhone: '0900000000',
          Address: 'Dia chi',
        },
        items: [[{ organizeId: 'org-khac', px: 1 }]],
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase.mock.calls[0][1]).toMatchObject({
      items: [[{ px: 1 }]],
    });
    expect(JSON.stringify(mockCallBase.mock.calls[0][1])).not.toContain(
      'org-khac',
    );
    // Identity/org vẫn từ session, không từ payload client.
    expect(mockCallBase.mock.calls[0][2]).toEqual({
      identity: { userCode: '000000', userName: 'Quan tri vien' },
      organizeId: 'org-session',
    });
  });
});
