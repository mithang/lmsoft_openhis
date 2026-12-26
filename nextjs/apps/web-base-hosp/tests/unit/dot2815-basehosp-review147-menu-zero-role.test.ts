import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FALLBACK_MENU_ITEMS,
  MENU_EMPTY_MESSAGE,
  MENU_FALLBACK_MESSAGE,
  fetchDynamicMenu,
  parseMenuResponse,
} from '@/lib/dynamic-menu';

/**
 * dot-2815 review147 slice3 (X-03/A020, residual r146: fake 0-role nav
 * tối thiểu 2 link + alert nhưng GET /api/menu 502 upstream, chưa phải
 * menu rỗng trung thực).
 * Nguồn gốc: BaseAPI SystemController.GetMenuList FAIL (40004, msg
 * "Id cơ sở và thông tin vai trò không được để trống") khi
 * RoleIdList.Count==0 — user thường chưa được cấp vai trò nào luôn
 * nhận 502 "Không lấy được menu… thử lại" dù không phải lỗi tạm thời,
 * thử lại không bao giờ hết. BFF đã fail-closed org từ session
 * (NO_ORGANIZE 403 trước upstream) và Data luôn dựng non-null, nên
 * FAIL đúng mã+msg đó chỉ còn nghĩa RoleIdList rỗng -> menu rỗng
 * trung thực 200 (data/authorizeMenu [], echo userCode, no-store),
 * client hiện empty tối thiểu [/ , /thong-bao] + thông báo chưa cấp.
 * Root/Administrator 0-role KHÔNG map rỗng: nhánh service
 * isRoot/isAdministrator không cần role (menu hệ thống), rỗng sẽ che
 * lỗi cấu hình/seed — giữ 502 upstream + fallback alert fail-closed.
 * Lỗi upstream khác (khác mã/msg, thiếu org phiên) giữ 502.
 * Kèm defect client: root authorizeMenu=null + data=[] (rỗng thật
 * SUCCESS null->[] dot-2188) từng rơi fallback "không tải được"
 * thay vì empty; data thiếu/hỏng vẫn fallback.
 * Senior tự approve (quy trình 6 bước; least-privilege VN nhóm 3/4
 * mục 5, trạng thái rỗng tường minh khác lỗi như admin console
 * healthcare Epic/Cerner/Oracle Health).
 */

const ZERO_ROLE_MSG = 'Id cơ sở và thông tin vai trò không được để trống';
const zeroRoleError = () =>
  Object.assign(new Error(ZERO_ROLE_MSG), { code: 40004 });

const mocks = vi.hoisted(() => ({
  getOrAdoptSession: vi.fn(),
  getMenuList: vi.fn(),
  fetchSysItems: vi.fn(),
}));

vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: mocks.getOrAdoptSession,
  applySessionCookie: (_req: unknown, _res: unknown, response: unknown) =>
    response,
}));
vi.mock('@/lib/baseapi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/baseapi')>();
  return { ...actual, getMenuList: mocks.getMenuList };
});
vi.mock('@/lib/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/catalog')>();
  return { ...actual, fetchSysItems: mocks.fetchSysItems };
});

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(join(appRoot, 'docs/menu-matrix.md'), 'utf8');
const FALLBACK_HREFS = FALLBACK_MENU_ITEMS.map((i) => i.href);

describe('dot-2815 GET /api/menu user thường 0-role -> rỗng trung thực', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: {
        userId: 'u-zero',
        userCode: 'ZZFAKE_ZERO_ROLE',
        organizeId: 'org-1',
        topOrganizeId: 'top-1',
      },
    });
    mocks.getMenuList.mockRejectedValue(zeroRoleError());
    mocks.fetchSysItems.mockResolvedValue([
      { type: 'OrganizeType', items: [{ name: 'Tap doan', code: '001', zt: '1' }] },
    ]);
  });

  it('0-role: 200 echo userCode + data/authorizeMenu rỗng + no-store, client empty 2 link', async () => {
    const { GET } = await import('@/app/api/menu/route');
    const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    const body = await res.json();
    expect(body).toMatchObject({
      ok: true,
      userCode: 'ZZFAKE_ZERO_ROLE',
      data: [],
      authorizeMenu: [],
      orphanCount: 0,
    });
    const state = parseMenuResponse(body, 'ZZFAKE_ZERO_ROLE');
    expect(state.kind).toBe('empty');
    expect(state.message).toBe(MENU_EMPTY_MESSAGE);
    expect(state.items.map((i) => i.href)).toEqual(FALLBACK_HREFS);
    // Chéo danh tính vẫn fallback, không nhận rỗng của người khác.
    expect(parseMenuResponse(body, 'ZZFAKE_MENU_A').kind).toBe('fallback');
  });

  it('0-role + preload=1: vẫn đủ dataItems preload, menu rỗng', async () => {
    const { GET } = await import('@/app/api/menu/route');
    const res = await GET(
      new NextRequest('http://127.0.0.1:3533/api/menu?preload=1'),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual([]);
    expect(body.authorizeMenu).toEqual([]);
    expect(body.dataItems).toEqual({ OrganizeType: { '001': 'Tap doan' } });
  });

  it('root/administrator 0-role: giữ 502 UPSTREAM, không fake menu rỗng', async () => {
    const { GET } = await import('@/app/api/menu/route');
    for (const flag of [{ isRoot: true }, { isAdministrator: true }]) {
      mocks.getOrAdoptSession.mockResolvedValue({
        operator: {
          userId: 'u-root',
          userCode: 'ZZFAKE_ROOT',
          organizeId: 'org-1',
          ...flag,
        },
      });
      const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu'));
      expect(res.status).toBe(502);
      expect((await res.json()).kind).toBe('UPSTREAM');
    }
  });

  it('lỗi upstream khác mã/msg hoặc thiếu org phiên: giữ 502, không rỗng giả', async () => {
    const { GET } = await import('@/app/api/menu/route');
    const cases: Array<() => void> = [
      () =>
        mocks.getMenuList.mockRejectedValue(
          Object.assign(new Error(ZERO_ROLE_MSG), { code: 20000 }),
        ),
      () =>
        mocks.getMenuList.mockRejectedValue(
          Object.assign(new Error('Lỗi hệ thống'), { code: 40004 }),
        ),
      () => {
        mocks.getOrAdoptSession.mockResolvedValue({
          operator: { userId: 'u-zero', userCode: 'ZZFAKE_ZERO_ROLE' },
        });
        mocks.getMenuList.mockRejectedValue(zeroRoleError());
      },
    ];
    for (const setup of cases) {
      setup();
      const res = await GET(new NextRequest('http://127.0.0.1:3533/api/menu'));
      expect(res.status).toBe(502);
      expect((await res.json()).ok).toBe(false);
    }
  });
});

describe('dot-2815 client: root rỗng thật vs lỗi upstream', () => {
  it('authorizeMenu null + data [] -> empty tối thiểu, không fallback lỗi', () => {
    const s = parseMenuResponse(
      { ok: true, userCode: 'ZZFAKE_ROOT', data: [], authorizeMenu: null },
      'ZZFAKE_ROOT',
    );
    expect(s.kind).toBe('empty');
    expect(s.message).toBe(MENU_EMPTY_MESSAGE);
    expect(s.items.map((i) => i.href)).toEqual(FALLBACK_HREFS);
  });

  it('authorizeMenu null + data thiếu/hỏng -> fallback (không đoán rỗng)', () => {
    for (const data of [undefined, null, 'x', [null]]) {
      const s = parseMenuResponse(
        { ok: true, userCode: 'ZZFAKE_ROOT', data, authorizeMenu: null },
        'ZZFAKE_ROOT',
      );
      expect(s.kind).toBe('fallback');
    }
  });

  it('HTTP 502 UPSTREAM -> fallback tối thiểu + alert message, không menu cũ', async () => {
    const fetchFn = (async () => ({
      ok: false,
      status: 502,
      json: async () => ({ ok: false, kind: 'UPSTREAM' }),
    })) as unknown as typeof fetch;
    const s = await fetchDynamicMenu(fetchFn, {
      expectedUserCode: 'ZZFAKE_ROOT',
    });
    expect(s.kind).toBe('fallback');
    expect(s.message).toBe(MENU_FALLBACK_MESSAGE);
    expect(s.items.map((i) => i.href)).toEqual(FALLBACK_HREFS);
  });

  it('docs/menu-matrix.md ghi §12 dot-2815 + residual root 0-role', () => {
    expect(doc).toContain('dot-2815');
    expect(doc).toContain('0-role');
  });
});
