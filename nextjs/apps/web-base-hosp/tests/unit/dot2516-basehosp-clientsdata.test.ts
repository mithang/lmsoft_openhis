import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildAuthorizeMenu,
  buildDataItems,
  ClientsDataConflictError,
  normalizeMenuRows,
} from '@/lib/clients-data';

/**
 * dot-2516 (review73 slice1, A020 ClientsData/GetClientsDataJson + X-03):
 * gốc .NET trả {dataItems: SysItems.Code -> {detail Code: Name},
 * authorizeMenu: cây ChildNodes từ GetMenuListByTopOrg (zt=1, Target !=
 * subpage, OrderBy px, gốc ParentId==null, root -> null)}.
 * Defect Next trước dot này: /api/menu chỉ trả phẳng theo thứ tự upstream
 * (BaseAPI nhánh non-admin không sort px + AddRange trùng 2 đường quyền),
 * dedupe id first-wins lặng cả khi cùng id khác danh tính, không có cây
 * authorizeMenu, không có preload dataItems.
 * Cập nhật mẫu 3 S6 (nền ddef155e1): mock operator bổ sung userCode —
 * dot-2809 chặn 401 khi operator thiếu userCode (trước cả kiểm org/
 * preload) và dot-2803 echo userCode trong payload 200; fixture cũ chỉ
 * có userId nên 5 test route đều nhận 401, không phải defect route.
 */
const row = (over: Record<string, unknown>) => ({
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Quan ly he thong',
  enName: null,
  code: null,
  appId: null,
  icon: null,
  urlAddress: null,
  target: null,
  px: 2,
  description: null,
  zt: '1',
  ...over,
});

describe('normalizeMenuRows', () => {
  it('sort px tăng dần, px null đứng trước (OrderBy .NET), ổn định khi bằng px', () => {
    const rows = normalizeMenuRows([
      row({ id: 'c', px: 3 }),
      row({ id: 'a', px: null }),
      row({ id: 'b1', px: 1 }),
      row({ id: 'b2', px: 1 }),
    ] as never);
    expect(rows.map((r) => r.id)).toEqual(['a', 'b1', 'b2', 'c']);
  });

  it('trùng id giống hệt (vendor AddRange 2 đường quyền) dedupe còn 1', () => {
    const rows = normalizeMenuRows([row({}), row({})] as never);
    expect(rows).toHaveLength(1);
  });

  it('trùng id khác danh tính (name/parentId/url) fail-closed, không first-wins lặng', () => {
    expect(() =>
      normalizeMenuRows([row({}), row({ name: 'Khac' })] as never),
    ).toThrow(ClientsDataConflictError);
    expect(() =>
      normalizeMenuRows([row({}), row({ parentId: 'p9' })] as never),
    ).toThrow(ClientsDataConflictError);
  });
});

describe('buildAuthorizeMenu', () => {
  it('dựng cây ChildNodes đúng gốc: gốc ParentId null, con lồng, sort px từng cấp', () => {
    const { tree, orphanCount } = buildAuthorizeMenu(
      normalizeMenuRows([
        row({ id: 'child2', parentId: 'root', px: 2, name: 'Con 2' }),
        row({ id: 'root', px: 1 }),
        row({ id: 'child1', parentId: 'root', px: 1, name: 'Con 1' }),
        row({ id: 'grand', parentId: 'child1', px: 1, name: 'Chau' }),
      ] as never),
    );
    expect(orphanCount).toBe(0);
    expect(tree).toHaveLength(1);
    expect(tree[0].ChildNodes.map((n) => n.id)).toEqual(['child1', 'child2']);
    expect(tree[0].ChildNodes[0].ChildNodes.map((n) => n.id)).toEqual(['grand']);
    expect(tree[0].ChildNodes[1].ChildNodes).toEqual([]);
  });

  it('orphan (parent không trong tập được quyền / parentId rỗng / tự cha / vòng) bị loại khỏi cây như ToMenuJson, đếm tường minh, không treo', () => {
    const { tree, orphanCount } = buildAuthorizeMenu(
      normalizeMenuRows([
        row({ id: 'root', px: 1 }),
        row({ id: 'orphan', parentId: 'missing', px: 1 }),
        row({ id: 'empty-parent', parentId: '', px: 1 }),
        row({ id: 'self', parentId: 'self', px: 1 }),
        row({ id: 'cycle-a', parentId: 'cycle-b', px: 1 }),
        row({ id: 'cycle-b', parentId: 'cycle-a', px: 1 }),
      ] as never),
    );
    expect(tree.map((n) => n.id)).toEqual(['root']);
    expect(orphanCount).toBe(5);
  });
});

describe('buildDataItems', () => {
  it('map type -> {code: name} đúng dataItems gốc', () => {
    expect(
      buildDataItems([
        { type: 'OrganizeType', items: [{ name: 'Tap doan', code: '001', zt: '1' }] },
        { type: 'Empty', items: [] },
      ]),
    ).toEqual({ OrganizeType: { '001': 'Tap doan' }, Empty: {} });
  });

  it('trùng code trong loại / trùng type fail-closed như Dictionary.Add gốc', () => {
    expect(() =>
      buildDataItems([
        {
          type: 'T',
          items: [
            { name: 'A', code: '1', zt: '1' },
            { name: 'B', code: '1', zt: '1' },
          ],
        },
      ]),
    ).toThrow(ClientsDataConflictError);
    expect(() =>
      buildDataItems([
        { type: 'T', items: [] },
        { type: 'T', items: [] },
      ]),
    ).toThrow(ClientsDataConflictError);
  });
});

const mocks = vi.hoisted(() => ({
  getOrAdoptSession: vi.fn(),
  getMenuList: vi.fn(),
  fetchSysItems: vi.fn(),
}));

vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: mocks.getOrAdoptSession,
  applySessionCookie: (_req: unknown, _res: unknown, response: unknown) => response,
}));
vi.mock('@/lib/baseapi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/baseapi')>();
  return { ...actual, getMenuList: mocks.getMenuList };
});
vi.mock('@/lib/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/catalog')>();
  return { ...actual, fetchSysItems: mocks.fetchSysItems };
});

describe('GET /api/menu (preload ClientsData)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getMenuList.mockResolvedValue([
      row({ id: 'child', parentId: 'root', px: 1, name: 'Con' }),
      row({ id: 'root', px: 2 }),
      row({ id: 'root', px: 2 }),
    ]);
    mocks.fetchSysItems.mockResolvedValue([
      { type: 'OrganizeType', items: [{ name: 'Tap doan', code: '001', zt: '1' }] },
    ]);
  });

  it('menu?preload=1: payload dataItems + authorizeMenu cây, org từ session', async () => {
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: { userId: 'u1', userCode: 'u1', organizeId: 'org-1', topOrganizeId: 'top-1' },
    });
    const { GET } = await import('@/app/api/menu/route');
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu?preload=1'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.dataItems).toEqual({ OrganizeType: { '001': 'Tap doan' } });
    expect(body.userCode).toBe('u1');
    expect(body.authorizeMenu).toHaveLength(1);
    expect(body.authorizeMenu[0].id).toBe('root');
    expect(body.authorizeMenu[0].ChildNodes.map((n: { id: string }) => n.id)).toEqual(['child']);
    expect(mocks.fetchSysItems).toHaveBeenCalledWith('org-1');
  });

  it('menu?preload=1: root -> authorizeMenu null + từ điển chung *, đúng gốc', async () => {
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: { userId: 'root1', userCode: 'root1', organizeId: 'org-1', isRoot: true },
    });
    const { GET } = await import('@/app/api/menu/route');
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu?preload=1'));
    const body = await res.json();
    expect(body.authorizeMenu).toBeNull();
    expect(mocks.fetchSysItems).toHaveBeenCalledWith('*');
  });

  it('menu?preload=1: anon 401 không gọi upstream; thiếu org 403 NO_ORGANIZE', async () => {
    const { GET } = await import('@/app/api/menu/route');
    mocks.getOrAdoptSession.mockResolvedValue(null);
    expect((await GET(new NextRequest('http://127.0.0.1:3533/api/menu?preload=1'))).status).toBe(401);
    mocks.getOrAdoptSession.mockResolvedValue({ operator: { userId: 'u1', userCode: 'u1' } });
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu?preload=1'));
    expect(res.status).toBe(403);
    expect((await res.json()).kind).toBe('NO_ORGANIZE');
    expect(mocks.getMenuList).not.toHaveBeenCalled();
    expect(mocks.fetchSysItems).not.toHaveBeenCalled();
  });

  it('menu?preload=1: xung đột danh tính menu -> 502 tường minh', async () => {
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: { userId: 'u1', userCode: 'u1', organizeId: 'org-1' },
    });
    mocks.getMenuList.mockResolvedValue([row({}), row({ name: 'Khac' })]);
    const { GET } = await import('@/app/api/menu/route');
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu?preload=1'));
    expect(res.status).toBe(502);
    expect((await res.json()).ok).toBe(false);
  });

  it('menu: data phẳng đã sort px + dedupe, kèm authorizeMenu cây + orphanCount', async () => {
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: { userId: 'u1', userCode: 'u1', organizeId: 'org-1' },
    });
    const { GET } = await import('@/app/api/menu/route');
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.map((n: { id: string }) => n.id)).toEqual(['child', 'root']);
    expect(body.authorizeMenu[0].ChildNodes.map((n: { id: string }) => n.id)).toEqual(['child']);
    expect(body.orphanCount).toBe(0);
  });
});
