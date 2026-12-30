import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE_FORBIDDEN_FIELDS, sanitizeBasePayload } from '@/lib/base-actions';
import { baseBffGet, baseBffPost, stripClientIdentitySignature } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

/**
 * dot-3383 — vòng 7 slice 2/6 web-base-web: defense-in-depth cắt
 * identitySig/identityNonce do client tự khai tại biên BFF trước
 * khi dispatch /api/base, theo mẫu web-base-hosp
 * session-identity-guard/base-bff (dot-2807/2813/2822).
 * Planning/Review: sanitizeBasePayload trước đây chưa cấm hai khóa
 * này nên biến thể mọi hoa-thường lồng trong payload/entity/mảng
 * sống sót tới callBase, cạnh identitySig thật BFF ký trong
 * envelope (slice 1 base-api/env) — backend .NET bind JSON không
 * phân biệt hoa-thường nên mơ hồ, nonce giả còn có thể bị dedupe
 * phía backend dùng chặn envelope thật.
 * Quyết định senior: hai lớp độc lập — BASE_FORBIDDEN_FIELDS
 * (base-actions) cắt ở sanitize và stripClientIdentitySignature
 * (base-bff) cắt đệ quy lần nữa ngay trước validator/upstream;
 * không đổi nghiệp vụ/route, khóa nghiệp vụ tương tự tên
 * (identitySigExtra...) giữ nguyên. callBase mock hoàn toàn —
 * không mạng/DB, không secret thật trong test.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-3383',
  userCode: 'NV3383',
  userName: 'Người kiểm 3383',
  organizeId: 'org-3383',
  topOrganizeId: 'top-org-3383',
};

function authedRequest(
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    ...init,
    headers: { cookie: `${SESSION_COOKIE}=${id}`, ...(init.headers ?? {}) },
  });
}

function postJson(body: unknown): NextRequest {
  return authedRequest('/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** Mọi khóa trong cây kết quả, thường hóa — khẳng định không sót khóa giả. */
function allKeysLower(value: unknown, acc: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) allKeysLower(item, acc);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      acc.push(k.toLowerCase());
      allKeysLower(v, acc);
    }
  }
  return acc;
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
});

describe('dot-3383 stripClientIdentitySignature (lớp BFF)', () => {
  it('cắt sig/nonce mọi hoa-thường, lồng entity/mảng/mảng lồng mảng; giữ nghiệp vụ', () => {
    const cleaned = stripClientIdentitySignature({
      keyword: 'khoa',
      identitySig: 'gia-1',
      IdentityNonce: 'gia-2',
      entity: {
        Name: 'Khoa Nội',
        IDENTITYSIG: 'gia-3',
        identitynonce: 'gia-4',
        ParentId: null,
        Sort: 3,
        IsActive: true,
        Note: '',
      },
      rows: [
        { Code: 'K1', IdentitySig: 'gia-5' },
        [[{ Code: 'K2', IDENTITYNONCE: 'gia-6' }]],
        'scalar-giu-nguyen',
        null,
      ],
      pagination: { page: 1, rows: 20, iDeNtItYsIg: 'gia-7' },
    });
    expect(cleaned).toEqual({
      keyword: 'khoa',
      entity: { Name: 'Khoa Nội', ParentId: null, Sort: 3, IsActive: true, Note: '' },
      rows: [{ Code: 'K1' }, [[{ Code: 'K2' }]], 'scalar-giu-nguyen', null],
      pagination: { page: 1, rows: 20 },
    });
    expect(allKeysLower(cleaned)).not.toContain('identitysig');
    expect(allKeysLower(cleaned)).not.toContain('identitynonce');
  });

  it('khóa nghiệp vụ tên tương tự nhưng không trùng hẳn thì giữ nguyên', () => {
    const cleaned = stripClientIdentitySignature({
      identitySigExtra: 'giu-1',
      myIdentitySig: 'giu-2',
      identityNonce2: 'giu-3',
      identity: 'giu-4',
      sig: 'giu-5',
      nonce: 'giu-6',
    });
    expect(cleaned).toEqual({
      identitySigExtra: 'giu-1',
      myIdentitySig: 'giu-2',
      identityNonce2: 'giu-3',
      identity: 'giu-4',
      sig: 'giu-5',
      nonce: 'giu-6',
    });
  });

  it('không sửa tại chỗ input, trả cây mới', () => {
    const input = { entity: { Name: 'Khoa', identitySig: 'gia' }, rows: [{ identityNonce: 'gia' }] };
    const cleaned = stripClientIdentitySignature(input);
    expect(input.entity.identitySig).toBe('gia');
    expect(input.rows[0]?.identityNonce).toBe('gia');
    expect(cleaned).toEqual({ entity: { Name: 'Khoa' }, rows: [{}] });
    expect(cleaned).not.toBe(input);
    expect(cleaned.entity).not.toBe(input.entity);
  });

  it('__proto__ bị bỏ, không ô nhiễm prototype object kết quả', () => {
    const input = JSON.parse(
      '{"__proto__":{"polluted3383":true},"keyword":"x","entity":{"__proto__":{"polluted3383":true},"Name":"Khoa"}}',
    ) as Record<string, unknown>;
    const cleaned = stripClientIdentitySignature(input);
    expect(cleaned).toEqual({ keyword: 'x', entity: { Name: 'Khoa' } });
    expect(Object.hasOwn(cleaned, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>).polluted3383).toBeUndefined();
    expect(Object.getPrototypeOf(cleaned)).toBe(Object.prototype);
  });

  it('cấu trúc vòng/dùng chung tham chiếu không đệ quy vô hạn hay bùng nổ', () => {
    const cyclic: Record<string, unknown> = { Name: 'Khoa', identitySig: 'gia' };
    cyclic.self = cyclic;
    cyclic.list = [cyclic];
    const cleaned = stripClientIdentitySignature(cyclic) as Record<string, unknown>;
    expect(cleaned.Name).toBe('Khoa');
    expect(Object.keys(cleaned)).not.toContain('identitySig');
    // Vòng được giữ bằng cùng một object đã cắt (WeakMap), không nhân bản.
    expect(cleaned.self).toBe(cleaned);
    expect((cleaned.list as unknown[])[0]).toBe(cleaned);

    const shared = { Code: 'K1', IdentityNonce: 'gia' };
    const dag = stripClientIdentitySignature({ a: shared, b: [shared] });
    expect(dag.a).toEqual({ Code: 'K1' });
    expect(dag.b[0]).toBe(dag.a);
  });

  it('lồng quá sâu bị cắt thành rỗng theo kiểu chứa, không tràn ngăn xếp', () => {
    let deep: Record<string, unknown> = { Name: 'đáy', identitySig: 'gia' };
    for (let i = 0; i < 200; i += 1) deep = { child: deep };
    const cleaned = stripClientIdentitySignature(deep);
    expect(() => JSON.stringify(cleaned)).not.toThrow();
    expect(JSON.stringify(cleaned)).not.toContain('identitySig');
    expect(JSON.stringify(cleaned)).not.toContain('đáy');
  });
});

describe('dot-3383 sanitizeBasePayload (lớp một, base-actions)', () => {
  it('BASE_FORBIDDEN_FIELDS cấm identitysig/identitynonce', () => {
    expect(BASE_FORBIDDEN_FIELDS.has('identitysig')).toBe(true);
    expect(BASE_FORBIDDEN_FIELDS.has('identitynonce')).toBe(true);
  });

  it('cắt sig/nonce mọi hoa-thường/cấp lồng, giữ entity.ParentId null tường minh', () => {
    const cleaned = sanitizeBasePayload({
      keyword: 'khoa',
      IdentitySig: 'gia-1',
      entity: { Name: 'Khoa Nội', ParentId: null, IDENTITYNONCE: 'gia-2' },
      rows: [{ Code: 'K1', identitysig: 'gia-3' }, [[{ IdentityNonce: 'gia-4' }]]],
    });
    expect(cleaned).toEqual({
      keyword: 'khoa',
      entity: { Name: 'Khoa Nội', ParentId: null },
      rows: [{ Code: 'K1' }, [[{}]]],
    });
    expect(allKeysLower(cleaned)).not.toContain('identitysig');
    expect(allKeysLower(cleaned)).not.toContain('identitynonce');
  });
});

describe('dot-3383 dispatch /api/base cắt trước callBase', () => {
  it('POST ghi: payload tới callBase không còn sig/nonce client, nghiệp vụ nguyên vẹn', async () => {
    mockCallBase.mockResolvedValue({ message: 'ok' });
    const res = await baseBffPost(
      postJson({
        action: 'User_SubmitForm',
        identitySig: 'gia-top',
        IdentityNonce: 'gia-top-2',
        entity: {
          FullName: 'Nguyễn Văn A',
          ParentId: null,
          IDENTITYSIG: 'gia-entity',
          Roles: [{ RoleId: 'r1', identityNonce: 'gia-row' }],
        },
        keyword: 'nguyen',
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    const [action, payload, ctx, kind] = mockCallBase.mock.calls[0] as [
      string,
      Record<string, unknown>,
      { organizeId: string },
      string,
    ];
    expect(action).toBe('User_SubmitForm');
    expect(kind).toBe('ack');
    expect(ctx.organizeId).toBe('top-org-3383');
    expect(payload).toEqual({
      entity: { FullName: 'Nguyễn Văn A', ParentId: null, Roles: [{ RoleId: 'r1' }] },
      keyword: 'nguyen',
    });
    expect(allKeysLower(payload)).not.toContain('identitysig');
    expect(allKeysLower(payload)).not.toContain('identitynonce');
  });

  it('GET đọc: sig/nonce trên query string cũng bị cắt, page ép số như cũ', async () => {
    mockCallBase.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
    const res = await baseBffGet(
      authedRequest(
        '/api/base?action=Organize_GetGridJson&page=1&keyword=x&identitySig=gia&IDENTITYNONCE=gia2',
      ),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({ page: 1, keyword: 'x' });
  });

  it('orgScope do BFF tự thêm cho danh mục dùng chung vẫn đi, sig client vẫn bị cắt', async () => {
    mockCallBase.mockResolvedValue({ message: 'ok' });
    const res = await baseBffPost(
      postJson({
        action: 'SysDiagnosis_SubmitForm',
        identityNonce: 'gia',
        entity: { Name: 'Chẩn đoán mẫu', IdentitySig: 'gia-2' },
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({
      entity: { Name: 'Chẩn đoán mẫu' },
      orgScope: '*',
    });
  });

  it('khóa nguồn: dispatch strip sau sanitize, trước upstream', () => {
    const bff = readFileSync(join(process.cwd(), 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain('stripClientIdentitySignature(sanitizeBasePayload(rawInput, action))');
    const actions = readFileSync(join(process.cwd(), 'src/lib/base-actions.ts'), 'utf8');
    expect(actions).toContain("'identitysig', 'identitynonce'");
  });
});
