import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FALLBACK_MENU_ITEMS,
  fetchDynamicMenu,
  parseMenuResponse,
  pinnedNavItems,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2803 review145 slice2 (X-03/A020, đóng trọn menu động sau
 * dot-2770/2784/2790/2797). Audit residual tìm 2 defect thật:
 * 1. Payload GET /api/menu không mang danh tính và client chấp nhận
 *    mọi payload ok: cookie đổi giữa chừng (đăng xuất/đăng nhập tài
 *    khoản khác ở tab khác, session adopt) thì menu của tài khoản B
 *    hiện dưới Shell của A — lộ cấu trúc chức năng không thuộc phiên
 *    đang hiển thị, trái least-privilege quyết định VN nhóm 3/4 mục 5.
 *    BFF nay echo `userCode` của operator phiên; client chỉ nhận khi
 *    khớp userCode Shell đang hiển thị, lệch/thiếu -> fallback tối
 *    thiểu fail-closed (không menu người khác, không full menu).
 * 2. Trùng `id` node: cây authorizeMenu chấp nhận 2 node cùng id
 *    (key React trùng, active/render mơ hồ), data phẳng root thì
 *    Map ghi đè lặng node trước (nhãn/đích của node sau thắng không
 *    dấu vết) — trái fail-closed trùng-id của normalizeMenuRows ở
 *    BFF (dot-2516). Nay trùng id ở bất kỳ tầng nào -> fallback.
 * Senior tự approve (quy trình 6 bước; mẫu admin console healthcare
 * Epic/Cerner/Oracle Health: nav gắn danh tính phiên, payload lệch
 * danh tính bị loại tường minh thay vì hiển thị thừa quyền).
 * Chứng minh 2 bộ quyền fake khác nhau cho 2 menu khác nhau, payload
 * chéo danh tính + lỗi/rỗng đều về tối thiểu — thuần dữ liệu, không
 * login/DB/ghi.
 */

const appRoot = join(__dirname, '..', '..');
const navSrc = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);
const routeSrc = readFileSync(
  join(appRoot, 'src', 'app', 'api', 'menu', 'route.ts'),
  'utf8',
);
const doc = readFileSync(join(appRoot, 'docs', 'menu-matrix.md'), 'utf8');

function node(id: string, name: string, urlAddress: string | null, children: unknown[] = []) {
  return { id, name, urlAddress, ChildNodes: children };
}

/** Tài khoản fake A: quyền tổ chức (người dùng + vai trò). */
const payloadA = {
  ok: true,
  userCode: 'fake-a',
  authorizeMenu: [
    node('org', 'Tổ chức', null, [
      node('users', 'Người dùng', '/to-chuc/nguoi-dung'),
      node('roles', 'Vai trò', '/to-chuc/vai-tro'),
    ]),
  ],
};

/** Tài khoản fake B: chỉ quyền từ điển, không tổ chức. */
const payloadB = {
  ok: true,
  userCode: 'fake-b',
  authorizeMenu: [
    node('dict', 'Từ điển', null, [
      node('dict-type', 'Loại từ điển', '/tu-dien/loai-tu-dien'),
    ]),
  ],
};

function hrefs(items: DynamicMenuItem[]): (string | null)[] {
  return items.flatMap((i) => [i.href, ...hrefs(i.children)]);
}

const FALLBACK_HREFS = FALLBACK_MENU_ITEMS.map((i) => i.href);

describe('dot-2803 hai bộ quyền fake cho hai menu khác nhau', () => {
  it('A thấy tổ chức, B thấy từ điển, không lẫn nhau', () => {
    const a = parseMenuResponse(payloadA, 'fake-a');
    const b = parseMenuResponse(payloadB, 'fake-b');
    expect(a.kind).toBe('authorized');
    expect(b.kind).toBe('authorized');
    expect(hrefs(pinnedNavItems(a))).toEqual([
      '/',
      '/thong-bao',
      null,
      '/to-chuc/nguoi-dung',
      '/to-chuc/vai-tro',
    ]);
    expect(hrefs(pinnedNavItems(b))).toEqual([
      '/',
      '/thong-bao',
      null,
      '/tu-dien/loai-tu-dien',
    ]);
    expect(hrefs(a.items)).not.toContain('/tu-dien/loai-tu-dien');
    expect(hrefs(b.items)).not.toContain('/to-chuc/nguoi-dung');
  });

  it('payload của B đưa cho phiên A (cookie đổi giữa chừng) -> fallback tối thiểu', () => {
    const crossed = parseMenuResponse(payloadB, 'fake-a');
    expect(crossed.kind).toBe('fallback');
    expect(hrefs(crossed.items)).toEqual(FALLBACK_HREFS);
    expect(crossed.message).toBeTruthy();
  });

  it('payload thiếu userCode khi phiên có danh tính -> fallback, không đoán', () => {
    const noIdentity: Record<string, unknown> = { ...payloadA };
    delete noIdentity.userCode;
    const state = parseMenuResponse(noIdentity, 'fake-a');
    expect(state.kind).toBe('fallback');
    expect(hrefs(state.items)).toEqual(FALLBACK_HREFS);
  });

  it('fetchDynamicMenu truyền expectedUserCode và loại payload chéo', async () => {
    const fetchB = (async () =>
      new Response(JSON.stringify(payloadB), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    const crossed = await fetchDynamicMenu(fetchB, { expectedUserCode: 'fake-a' });
    expect(crossed.kind).toBe('fallback');
    const own = await fetchDynamicMenu(fetchB, { expectedUserCode: 'fake-b' });
    expect(own.kind).toBe('authorized');
  });
});

describe('dot-2803 trùng id fail-closed', () => {
  it('cây authorizeMenu 2 node cùng id khác đích -> fallback', () => {
    const dup = {
      ok: true,
      userCode: 'fake-a',
      authorizeMenu: [
        node('x', 'Người dùng', '/to-chuc/nguoi-dung'),
        node('x', 'Vai trò', '/to-chuc/vai-tro'),
      ],
    };
    const state = parseMenuResponse(dup, 'fake-a');
    expect(state.kind).toBe('fallback');
    expect(hrefs(state.items)).toEqual(FALLBACK_HREFS);
  });

  it('trùng id lồng sâu (cha/con) -> fallback', () => {
    const dup = {
      ok: true,
      userCode: 'fake-a',
      authorizeMenu: [
        node('org', 'Tổ chức', null, [node('org', 'Người dùng', '/to-chuc/nguoi-dung')]),
      ],
    };
    expect(parseMenuResponse(dup, 'fake-a').kind).toBe('fallback');
  });

  it('data phẳng root trùng id không ghi đè lặng -> fallback', () => {
    const dup = {
      ok: true,
      userCode: 'root-fake',
      authorizeMenu: null,
      data: [
        { id: 'm1', name: 'Người dùng', urlAddress: '/to-chuc/nguoi-dung', parentId: null },
        { id: 'm1', name: 'Vai trò', urlAddress: '/to-chuc/vai-tro', parentId: null },
      ],
    };
    const state = parseMenuResponse(dup, 'root-fake');
    expect(state.kind).toBe('fallback');
    expect(hrefs(state.items)).toEqual(FALLBACK_HREFS);
  });
});

describe('dot-2803 fallback fail-closed giữ nguyên', () => {
  it('menu rỗng của đúng danh tính -> empty tối thiểu + message riêng', () => {
    const state = parseMenuResponse(
      { ok: true, userCode: 'fake-c', authorizeMenu: [] },
      'fake-c',
    );
    expect(state.kind).toBe('empty');
    expect(hrefs(state.items)).toEqual(FALLBACK_HREFS);
  });

  it('href lạ/external/javascript bị loại, không thành link', () => {
    const state = parseMenuResponse(
      {
        ok: true,
        userCode: 'fake-a',
        authorizeMenu: [
          node('ok', 'Người dùng', '/to-chuc/nguoi-dung'),
          node('evil', 'Lạ', 'https://example.invalid/x'),
          node('js', 'JS', 'javascript:alert(1)'),
          node('unknown', 'Chưa có page', '/khong-co-trang-nay'),
        ],
      },
      'fake-a',
    );
    expect(state.kind).toBe('authorized');
    expect(hrefs(state.items)).toEqual(['/to-chuc/nguoi-dung']);
    expect(state.unmappedCount).toBe(3);
  });

  it('BFF echo userCode phiên và nav truyền expectedUserCode', () => {
    expect(routeSrc).toContain('userCode: operator.userCode');
    expect(navSrc).toContain('expectedUserCode: userCode');
    expect(doc).toContain('dot-2803');
  });
});
