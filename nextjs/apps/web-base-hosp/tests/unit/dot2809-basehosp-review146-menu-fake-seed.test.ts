import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FALLBACK_MENU_ITEMS,
  activeMenuItem,
  fetchDynamicMenu,
  parseMenuResponse,
  pinnedNavItems,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2809 review146 slice2 (X-03/A020, residual sau dot-2803 identity
 * echo): audit lỗ menu động còn lại + chuẩn bị seed 2 fake khác quyền.
 * Defect thật:
 * 1. expectedUserCode rỗng/trắng (Shell mất danh tính) từng TẮT kiểm
 *    danh tính dot-2803: payload menu của bất kỳ tài khoản nào cookie
 *    đang giữ đều hiện dưới Shell không danh tính. Nay caller đã truyền
 *    expected (DynamicMenuNav luôn truyền) mà rỗng/trắng -> fallback
 *    tối thiểu; BFF cũng 401 khi operator thiếu userCode.
 * 2. bfcache: back/forward khôi phục DOM menu authorized cũ không
 *    refetch — đăng xuất/đăng nhập tài khoản khác ở tab khác rồi quay
 *    lại vẫn thấy menu phiên trước (cache chéo user ở tầng trình
 *    duyệt, no-store dot-2784 không chặn bfcache). Nay pageshow
 *    persisted -> reset tối thiểu + fetch tươi.
 * Seed ZZFAKE_MENU_A/B (scripts/fake-seed/*zzfake146-menu*.sql, KHÔNG
 * chạy/login ở slice này): 2 tài khoản khóa + placeholder, 2 role org
 * demo cấp module đảo ngược (A Người dùng, B Quản lý từ điển —
 * lá B sửa dot-2820, ItemsType không tồn tại trong Sys_Module demo) kèm chuỗi
 * cha (BaseAPI không tự thêm cha, thiếu cha là orphan bị tỉa), cleanup
 * đảo ngược + verify SELECT-only để web-checker vòng sau chứng minh.
 * Senior tự approve (quy trình 6 bước; mẫu admin console healthcare:
 * nav gắn danh tính, khôi phục trang phải revalidate quyền).
 */

const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const navSrc = read('src/components/DynamicMenuNav.tsx');
const routeSrc = read('src/app/api/menu/route.ts');
const doc = read('docs/menu-matrix.md');
const seedPath = 'scripts/fake-seed/seed-zzfake146-menu.sql';
const cleanupPath = 'scripts/fake-seed/cleanup-zzfake146-menu.sql';
const verifyPath = 'scripts/fake-seed/verify-zzfake146-menu.sql';

function node(id: string, name: string, urlAddress: string | null, children: unknown[] = []) {
  return { id, name, urlAddress, ChildNodes: children };
}

/** ZZFAKE_MENU_A: chỉ nhánh tổ chức/người dùng. */
const payloadA = {
  ok: true,
  userCode: 'ZZFAKE_MENU_A',
  orphanCount: 0,
  authorizeMenu: [
    node('org', 'Tổ chức', null, [node('users', 'Người dùng', '/User/Index')]),
  ],
};
/** ZZFAKE_MENU_B: chỉ nhánh từ điển (đảo ngược A, lá thật dot-2820). */
const payloadB = {
  ok: true,
  userCode: 'ZZFAKE_MENU_B',
  orphanCount: 0,
  authorizeMenu: [
    node('sys', 'Quản lý hệ thống', null, [
      node('dict', 'Quản lý từ điển', '/ItemsData/Index'),
    ]),
  ],
};

function hrefs(items: DynamicMenuItem[]): (string | null)[] {
  return items.flatMap((i) => [i.href, ...hrefs(i.children)]);
}
const FALLBACK_HREFS = FALLBACK_MENU_ITEMS.map((i) => i.href);

describe('dot-2809 danh tính rỗng không tắt kiểm identity', () => {
  it('expected rỗng/trắng -> fallback tối thiểu, không menu cookie hiện tại', () => {
    for (const expected of ['', '   ']) {
      const s = parseMenuResponse(payloadA, expected);
      expect(s.kind).toBe('fallback');
      expect(hrefs(s.items)).toEqual(FALLBACK_HREFS);
    }
  });

  it('fetch kèm expected rỗng -> fallback; đúng ZZFAKE_MENU_A -> authorized', async () => {
    const mk = (body: unknown) =>
      (async () => ({ ok: true, json: async () => body })) as unknown as typeof fetch;
    expect((await fetchDynamicMenu(mk(payloadA), { expectedUserCode: '' })).kind).toBe(
      'fallback',
    );
    const a = await fetchDynamicMenu(mk(payloadA), {
      expectedUserCode: 'ZZFAKE_MENU_A',
    });
    expect(a.kind).toBe('authorized');
    expect(hrefs(a.items)).toContain('/to-chuc/nguoi-dung');
    expect(hrefs(a.items)).not.toContain('/tu-dien');
  });

  it('echo không phải chuỗi / lệch hoa thường -> fallback', () => {
    expect(
      parseMenuResponse({ ...payloadA, userCode: 123 }, 'ZZFAKE_MENU_A').kind,
    ).toBe('fallback');
    expect(parseMenuResponse(payloadA, 'zzfake_menu_a').kind).toBe('fallback');
  });

  it('BFF /api/menu 401 khi operator thiếu userCode (không echo rỗng)', () => {
    expect(routeSrc).toContain('operator.userCode');
    expect(routeSrc).toMatch(/userCode\?\.trim\(\)/);
  });
});

describe('dot-2809 bfcache không phát lại menu phiên trước', () => {
  it('DynamicMenuNav nghe pageshow persisted -> reset tối thiểu + refetch', () => {
    expect(navSrc).toContain('pageshow');
    expect(navSrc).toContain('persisted');
    expect(navSrc).toMatch(/setState\(LOADING_STATE\)/);
    expect(navSrc).toMatch(/reloadNonce|refetchNonce/);
  });
});

describe('dot-2809 hai fake đảo ngược: menu/active không lẫn', () => {
  it('A thấy Người dùng không Quản lý từ điển, B ngược lại; ghim đầu nav', () => {
    const a = pinnedNavItems(parseMenuResponse(payloadA, 'ZZFAKE_MENU_A'));
    const b = pinnedNavItems(parseMenuResponse(payloadB, 'ZZFAKE_MENU_B'));
    expect(hrefs(a).slice(0, 2)).toEqual(['/', '/thong-bao']);
    expect(hrefs(b).slice(0, 2)).toEqual(['/', '/thong-bao']);
    expect(hrefs(a)).toContain('/to-chuc/nguoi-dung');
    expect(hrefs(a)).not.toContain('/tu-dien');
    expect(hrefs(b)).toContain('/tu-dien');
    expect(hrefs(b)).not.toContain('/to-chuc/nguoi-dung');
    // Payload chéo danh tính vẫn fallback tối thiểu (dot-2803 giữ).
    expect(parseMenuResponse(payloadB, 'ZZFAKE_MENU_A').kind).toBe('fallback');
    expect(parseMenuResponse(payloadA, 'ZZFAKE_MENU_B').kind).toBe('fallback');
  });

  it('active chi tiết đúng 1 mục cho từng fake', () => {
    const a = pinnedNavItems(parseMenuResponse(payloadA, 'ZZFAKE_MENU_A'));
    const b = pinnedNavItems(parseMenuResponse(payloadB, 'ZZFAKE_MENU_B'));
    expect(activeMenuItem(a, '/to-chuc/nguoi-dung/ZZFAKE_MENU_A')?.href).toBe(
      '/to-chuc/nguoi-dung',
    );
    expect(activeMenuItem(b, '/tu-dien')?.href).toBe('/tu-dien');
    expect(activeMenuItem(a, '/tu-dien')?.href).not.toBe('/tu-dien');
  });
});

describe('dot-2809 seed ZZFAKE_MENU_A/B đảo ngược (script, không chạy)', () => {
  it('đủ seed/cleanup/verify, khóa + placeholder, không mật khẩu dùng được', () => {
    for (const p of [seedPath, cleanupPath, verifyPath]) {
      expect(existsSync(join(appRoot, p)), p).toBe(true);
    }
    const seed = read(seedPath);
    expect(seed).toContain('ZZFAKE_MENU_A');
    expect(seed).toContain('ZZFAKE_MENU_B');
    expect(seed).toContain('ZZFAKE146-LOCKED-NO-LOGIN');
    expect(seed).toMatch(/Locked/);
    expect(seed).not.toMatch(/'HospAdministrator'|'Administrator'/);
  });

  it('role org demo + cấp module đảo ngược kèm chuỗi cha, guard chống chiếm', () => {
    const seed = read(seedPath);
    expect(seed).toContain('Sys_Role');
    expect(seed).toContain('Sys_UserRole');
    expect(seed).toContain('Sys_RoleAuthorize');
    expect(seed).toContain('/User/Index');
    expect(seed).toContain('/ItemsData/Index');
    expect(seed).not.toContain('/ItemsType/Index');
    // Chuỗi cha đệ quy (BaseAPI không tự thêm cha -> orphan bị tỉa).
    expect(seed).toMatch(/WITH\s+chain|RECURSIVE|ParentId/i);
    expect(seed).toContain('THROW');
    expect(seed).toMatch(/BEGIN TRANSACTION/);
  });

  it('cleanup đảo ngược chỉ dòng marker; verify SELECT-only', () => {
    const cleanup = read(cleanupPath);
    expect(cleanup).toContain('ZZFAKE_MENU_A');
    expect(cleanup).toMatch(/DELETE/i);
    expect(cleanup).toMatch(/BEGIN TRANSACTION/);
    const verify = read(verifyPath);
    expect(verify).not.toMatch(/^\s*(INSERT|UPDATE|DELETE|MERGE)\b/im);
    expect(verify).toContain('ZZFAKE_MENU_A');
    expect(verify).toContain('ZZFAKE_MENU_B');
  });

  it('docs/menu-matrix.md ghi §11 dot-2809 + cách web-checker chứng minh', () => {
    expect(doc).toContain('dot-2809');
    expect(doc).toContain('ZZFAKE_MENU_A');
    expect(doc).toContain('ZZFAKE_MENU_B');
    expect(doc).toContain('seed-zzfake146-menu.sql');
  });
});
