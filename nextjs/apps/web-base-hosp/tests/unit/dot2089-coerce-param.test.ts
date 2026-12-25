import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { parseDictionaryQuery } from '@/lib/sys-dictionary';

/**
 * dot-2089 partial-fix44 — residual z.coerce.number() chưa guard ở
 * web-base-hosp (chan-doan/suppliers/nguoi-dung/sys-dictionary):
 * page=0x10->16, limit=1e2->100, offset= (rỗng)->0 từng thành phân
 * trang giả thay vì 400 (mẫu sett dot-1683). Nay qua intParamOf:
 * chỉ nguyên thập phân thuần, hỏng -> NaN -> schema 400.
 */
vi.mock('@/lib/session', () => ({
  SESSION_COOKIE: 'his_session',
  getSession: () => ({ topOrganizeId: 'org-1' }),
  // dot-2559: session-adopt goi withSessionRefresh khi khong adopt.
  withSessionRefresh: (_req: unknown, res: unknown) => res,
}));
vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: 'org-demo',
  filterDiagnoseByKeyword: (rows: unknown[]) => rows,
  getCachedHisDiagnose: async () => [],
  paginateDiagnose: (_rows: unknown[], page: number, pageSize: number) => ({
    rows: [],
    total: 0,
    page,
    pageSize,
    totalPages: 1,
  }),
}));
vi.mock('@/lib/hosp-api', () => ({
  DEMO_ORGANIZE_ID: 'org-demo',
  getSuppliers: async () => [],
  paginateSuppliers: (_rows: unknown[], page: number, pageSize: number) => ({
    rows: [],
    total: 0,
    page,
    pageSize,
    totalPages: 1,
  }),
}));
vi.mock('@/lib/users', () => ({
  getUsersOperator: () => ({ topOrganizeId: 'org-1' }),
  fetchSysUserPage: async (_op: unknown, q: { offset: number; limit: number }) => ({
    rows: [],
    total: 0,
    departmentFiltered: false,
    ...q,
  }),
  usersOk: (rows: unknown[], total: number, extra: object) =>
    Response.json({ ok: true, data: rows, total, ...extra }),
  usersError: () => Response.json({ ok: false }, { status: 502 }),
  usersUnauthorized: () => Response.json({ ok: false }, { status: 401 }),
}));

const req = (path: string) => new NextRequest(`http://127.0.0.1${path}`);

describe('dot-2089 parseDictionaryQuery không nhận hex/scientific/rỗng', () => {
  it('page/pageSize hỏng throw (route tu-dien map 400)', () => {
    for (const q of ['page=0x10', 'page=1e2', 'page=', 'page=1.5', 'pageSize=0x10', 'pageSize=']) {
      expect(() => parseDictionaryQuery(new URLSearchParams(q))).toThrow();
    }
  });
  it('nguyên thập phân thuần + mặc định giữ nguyên', () => {
    expect(parseDictionaryQuery(new URLSearchParams('page=2&pageSize=50'))).toMatchObject({
      page: 2,
      pageSize: 50,
    });
    expect(parseDictionaryQuery(new URLSearchParams(''))).toMatchObject({ page: 1, pageSize: 15 });
  });
});

describe('dot-2089 route chan-doan/suppliers/nguoi-dung trả 400 cho param giả', () => {
  it('chan-doan: page=0x10/1e2/rỗng -> 400, page=2 -> 200', async () => {
    const { GET } = await import('@/app/api/danh-muc/chan-doan/route');
    for (const q of ['page=0x10', 'page=1e2', 'page=', 'pageSize=1e2']) {
      expect((await GET(req(`/api/danh-muc/chan-doan?${q}`))).status).toBe(400);
    }
    expect((await GET(req('/api/danh-muc/chan-doan?page=2'))).status).toBe(200);
    expect((await GET(req('/api/danh-muc/chan-doan'))).status).toBe(200);
  });
  it('suppliers: page=0x10/pageSize= -> 400, mặc định -> 200', async () => {
    const { GET } = await import('@/app/api/hosp/suppliers/route');
    for (const q of ['page=0x10', 'pageSize=', 'page=1e2']) {
      expect((await GET(req(`/api/hosp/suppliers?${q}`))).status).toBe(400);
    }
    expect((await GET(req('/api/hosp/suppliers?page=2&pageSize=5'))).status).toBe(200);
  });
  it('nguoi-dung: offset=0x10/limit=1e2/offset= -> 400, offset=0 -> 200', async () => {
    const { GET } = await import('@/app/api/nguoi-dung/route');
    for (const q of ['offset=0x10', 'limit=1e2', 'offset=', 'limit=']) {
      expect((await GET(req(`/api/nguoi-dung?${q}`))).status).toBe(400);
    }
    expect((await GET(req('/api/nguoi-dung?offset=0&limit=20'))).status).toBe(200);
    expect((await GET(req('/api/nguoi-dung'))).status).toBe(200);
  });
});
