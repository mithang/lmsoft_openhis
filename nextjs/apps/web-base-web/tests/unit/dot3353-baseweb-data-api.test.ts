import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';
import {
  DEMO_ORGANIZE_ID,
  baseBffGet,
  baseBffPost,
  resolveBaseOrganizeId,
  validateBasePagination,
} from '@/lib/base-bff';
import { sessionOrganizeId } from '@/lib/code-lookups-server';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { resolveUserOrganizeId } from '@/lib/users';
import { resolveVisitNumOrganizeId } from '@/lib/visit-num';

/**
 * dot-3353 — slice 5/6 vòng 2 web-base-web, data/API/BFF envelope
 * fail-closed theo ma trận dot-3343 (chỉ api/bff + test):
 * 1. OrganizeId trắng không che org thật / không gửi trắng lên vendor
 *    ở các đường còn sót sau dot-3348: BFF chính /api/base
 *    (baseContextFromSession), Home/GetVisitNum, code-lookups,
 *    GetSysUserPage (users), SysOrg/GetOrgList (/api/co-so gửi
 *    nguyên văn khoảng trắng bao).
 * 2. /api/base page/rows/pagination có mặt mà hỏng -> 400, không
 *    nuốt thành mặc định page 1/rows 20 hay bind mờ phía vendor;
 *    vắng mặt giữ mặc định backend, hợp lệ ép số như cũ.
 * 3. /api/nguoi-dung/[account] bỏ decodeURIComponent lần 2 (sót sau
 *    dot-3348): tài khoản chứa '%' từng ném URIError -> 500.
 * Upstream callBase mock hoàn toàn — không mạng/DB.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-3353',
  userCode: 'NV3353',
  userName: 'Người kiểm 3353',
  organizeId: 'org-3353',
  topOrganizeId: 'top-org-3353',
};

function authedRequest(path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}): NextRequest {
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

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
});

describe('dot-3353 OrganizeId trắng không che org thật', () => {
  it('resolveBaseOrganizeId (/api/base): top trắng -> organizeId, trim, cả hai thiếu -> demo', () => {
    expect(resolveBaseOrganizeId({ topOrganizeId: ' top-1 ', organizeId: 'org-1' })).toBe('top-1');
    expect(resolveBaseOrganizeId({ topOrganizeId: '', organizeId: ' org-1 ' })).toBe('org-1');
    expect(resolveBaseOrganizeId({ topOrganizeId: '   ', organizeId: 'org-1' })).toBe('org-1');
    expect(resolveBaseOrganizeId({ topOrganizeId: null, organizeId: null })).toBe(DEMO_ORGANIZE_ID);
    expect(resolveBaseOrganizeId({})).toBe(DEMO_ORGANIZE_ID);
  });

  it('resolveVisitNumOrganizeId (Home/GetVisitNum): organizeId trắng -> topOrganizeId', () => {
    const op = (organizeId: string | null, topOrganizeId: string | null) =>
      ({ organizeId, topOrganizeId }) as OperatorModel;
    expect(resolveVisitNumOrganizeId(op(' org-1 ', 'top-1'))).toBe('org-1');
    expect(resolveVisitNumOrganizeId(op('', ' top-1 '))).toBe('top-1');
    expect(resolveVisitNumOrganizeId(op('  ', null))).toBe(DEMO_ORGANIZE_ID);
  });

  it('sessionOrganizeId (code-lookups) + resolveUserOrganizeId (GetSysUserPage)', () => {
    const op = (topOrganizeId: string | null, organizeId: string | null) =>
      ({ topOrganizeId, organizeId }) as OperatorModel;
    expect(sessionOrganizeId(op('', ' org-1 '))).toBe('org-1');
    expect(sessionOrganizeId(op('  ', null))).toBe(DEMO_ORGANIZE_ID);
    expect(resolveUserOrganizeId(op(' top-1 ', 'org-1'))).toBe('top-1');
    expect(resolveUserOrganizeId(op('', ' org-1 '))).toBe('org-1');
    expect(resolveUserOrganizeId(op('  ', null))).toBe('');
  });
});

describe('dot-3353 validateBasePagination', () => {
  it('vắng mặt/hợp lệ giữ nguyên, chuỗi nguyên ép số', () => {
    const absent: Record<string, unknown> = { keyword: 'x' };
    expect(validateBasePagination(absent)).toBeNull();
    expect(absent).toEqual({ keyword: 'x' });
    const ok: Record<string, unknown> = { page: '2', rows: 20, pagination: { page: '3', rows: '15' } };
    expect(validateBasePagination(ok)).toBeNull();
    expect(ok).toEqual({ page: 2, rows: 20, pagination: { page: 3, rows: 15 } });
  });

  it('hỏng mọi dạng -> lỗi, không mặc định lặng', () => {
    for (const bad of [
      { page: 'abc' },
      { page: '0x10' },
      { page: '1e2' },
      { page: '' },
      { page: '0' },
      { page: '-1' },
      { rows: '1.5' },
      { rows: 0 },
      { rows: -5 },
      { rows: 1.5 },
      { page: 2147483648 },
      { page: true },
      { rows: [20] },
      { pagination: 'page=1' },
      { pagination: { page: 'abc' } },
      { pagination: { rows: 0 } },
    ]) {
      expect(validateBasePagination({ ...bad }), JSON.stringify(bad)).not.toBeNull();
    }
  });
});

describe('dot-3353 dispatch /api/base fail-closed phân trang', () => {
  it('GET page/rows hỏng -> 400 envelope, không gọi upstream', async () => {
    for (const qs of ['page=abc', 'page=0', 'rows=-1', 'rows=1.5', 'pagination=x']) {
      const res = await baseBffGet(authedRequest(`/api/base?action=Organize_GetGridJson&${qs}`));
      expect(res.status, qs).toBe(400);
      expect(((await res.json()) as { ok: boolean }).ok).toBe(false);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('POST rows số lẻ/âm -> 400, không gọi upstream', async () => {
    const res = await baseBffPost(postJson({ action: 'User_SubmitForm', rows: 1.5 }));
    expect(res.status).toBe(400);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('GET hợp lệ (mục 32 ma trận Organize/GetGridJson) -> 200, page/rows ép số, org từ session', async () => {
    mockCallBase.mockResolvedValue({ rows: [], total: 0, page: 2, records: 0 });
    const res = await baseBffGet(
      authedRequest('/api/base?action=Organize_GetGridJson&page=2&rows=20&keyword=x'),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledWith(
      'Organize_GetGridJson',
      { page: 2, rows: 20, keyword: 'x' },
      expect.objectContaining({ organizeId: 'top-org-3353' }),
      'paged',
    );
  });

  it('vắng page/rows -> không tự thêm mặc định, backend Page() quyết như gốc', async () => {
    const res = await baseBffGet(authedRequest('/api/base?action=Organize_GetGridJson'));
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({});
  });
});

describe('dot-3353 khóa nguồn route sót sau dot-3348', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('/api/co-so dùng resolveManageOrganizeId, không gửi OrganizeId nguyên văn/DEMO trực tiếp', () => {
    const s = read('src/app/api/co-so/route.ts');
    expect(s).toContain('resolveManageOrganizeId(operator)');
    expect(s).not.toContain('DEMO_ORGANIZE_ID');
  });

  it('/api/nguoi-dung/[account] không decodeURIComponent lần 2', () => {
    const s = read('src/app/api/nguoi-dung/[account]/route.ts');
    expect(s).not.toContain('decodeURIComponent(');
  });

  it('không còn mẫu ?? org ở các helper BFF dữ liệu đã sửa', () => {
    for (const f of [
      'src/lib/base-bff.ts',
      'src/lib/visit-num.ts',
      'src/lib/code-lookups-server.ts',
      'src/lib/users.ts',
    ]) {
      const s = read(f);
      expect(s, f).not.toContain('topOrganizeId ?? operator.organizeId');
      expect(s, f).not.toContain('organizeId ?? operator.topOrganizeId');
    }
  });
});
