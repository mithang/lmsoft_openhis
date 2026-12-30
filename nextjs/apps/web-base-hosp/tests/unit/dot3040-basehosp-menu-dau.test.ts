import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  KNOWN_NEXT_HREFS,
  MENU_LABEL_BY_HREF,
  buildDynamicMenu,
  displayMenuLabel,
  parseMenuResponse,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-3040 (quy trình 6 bước, yêu cầu 2026-12-29: mọi nội dung
 * tiếng Việt hiển thị phải có dấu đầy đủ).
 *
 * Planning/Review (senior tự approve): web-checker thấy menu trái
 * "Menu he thong" / "Quan ly vai tro" và lời chào "Xin chào Quan
 * tri vien". Nguồn không phải chuỗi cứng trong Next: nhãn menu là
 * Sys_Module.Name từ DB (authorizeMenu/data phẳng qua /api/menu)
 * được DynamicMenuNav render nguyên văn; "Quan tri vien" là
 * userName từ DB ở trang chủ (ngoài allowed-path slice này, chỉ
 * giao helper dùng chung để slice trang chủ áp dụng). Mẫu HIS/EMR
 * admin console: nhãn điều hướng là thuật ngữ chuẩn của sản phẩm,
 * không phụ thuộc cách nhập dữ liệu gốc. Quyết định hiển thị:
 * 1) Tên đã có dấu (quản trị tùy biến) giữ nguyên.
 * 2) Tên không dấu khớp từ điển thuật ngữ đã biết -> bản có dấu,
 *    giữ nguyên ngữ nghĩa gốc (vd "Quan ly vai tro" ->
 *    "Quản lý vai trò", không rút thành "Vai trò").
 * 3) Lá không dấu lạ nhưng đích là route Next đã chứng minh ->
 *    nhãn chuẩn theo href (tiêu đề trang tương ứng); id/key và
 *    href/route tuyệt đối không đổi.
 * 4) Nhóm không dấu lạ (không đích, ngoài từ điển) giữ nguyên —
 *    không đoán dấu sai; ghi residual cho web-check/DB.
 * DOD: 3 chuỗi web-checker báo đều có dấu; cả 61 href đã biết có
 * nhãn chuẩn có dấu; id/href không đổi; targeted vitest + eslint.
 */

const appRoot = join(__dirname, '..', '..');
const DIACRITIC = /[À-ỹĐđ]/;

const node = (over: Record<string, unknown>) => ({
  id: 'm1',
  parentId: null,
  name: 'Nhom',
  urlAddress: null,
  ChildNodes: [],
  ...over,
});

function flatten(items: DynamicMenuItem[]): DynamicMenuItem[] {
  return items.flatMap((i) => [i, ...flatten(i.children)]);
}

describe('dot-3040 menu tiếng Việt có dấu (nguồn Sys_Module.Name không dấu)', () => {
  it('3 chuỗi web-checker báo: nhóm + lá + tên người dùng đều có dấu', () => {
    const state = buildDynamicMenu([
      node({
        id: 'g-sys',
        name: 'Menu he thong',
        ChildNodes: [
          node({
            id: 'role-1',
            parentId: 'g-sys',
            name: 'Quan ly vai tro',
            urlAddress: '/Role/Index',
          }),
        ],
      }),
    ]);
    expect(state.kind).toBe('authorized');
    const [group, leaf] = flatten(state.items);
    expect(group.label).toBe('Menu hệ thống');
    expect(group.id).toBe('g-sys');
    expect(group.href).toBeNull();
    expect(leaf.label).toBe('Quản lý vai trò');
    // Không đổi key/route.
    expect(leaf.id).toBe('role-1');
    expect(leaf.href).toBe('/to-chuc/vai-tro');
    // Helper dùng chung cho lời chào trang chủ (userName DB).
    expect(displayMenuLabel('Quan tri vien')).toBe('Quản trị viên');
  });

  it('root data phẳng (authorizeMenu=null) cũng được gắn dấu', () => {
    const state = parseMenuResponse({
      ok: true,
      authorizeMenu: null,
      data: [
        { id: 'g', parentId: null, name: 'Quan ly he thong', urlAddress: null },
        { id: 'c', parentId: 'g', name: 'Quan ly nguoi dung', urlAddress: '/User/Index' },
        { id: 'd', parentId: 'g', name: 'Quan ly tu dien', urlAddress: '/ItemsData/Index' },
      ],
    });
    expect(state.kind).toBe('authorized');
    expect(flatten(state.items).map((i) => [i.id, i.label, i.href])).toEqual([
      ['g', 'Quản lý hệ thống', null],
      ['c', 'Quản lý người dùng', '/to-chuc/nguoi-dung'],
      ['d', 'Quản lý từ điển', '/tu-dien'],
    ]);
  });

  it('cả 61 href đã biết có nhãn chuẩn có dấu; lá không dấu lạ dùng nhãn theo href', () => {
    expect(Object.keys(MENU_LABEL_BY_HREF).sort()).toEqual(
      [...KNOWN_NEXT_HREFS].sort(),
    );
    for (const href of KNOWN_NEXT_HREFS) {
      const label = MENU_LABEL_BY_HREF[href];
      expect(label, href).toBeTruthy();
      expect(DIACRITIC.test(label), `${href} -> ${label}`).toBe(true);
      const state = buildDynamicMenu([
        node({ id: `id-${href}`, name: 'Muc khong dau la', urlAddress: href }),
      ]);
      expect(state.kind, href).toBe('authorized');
      expect(state.items[0].id).toBe(`id-${href}`);
      expect(state.items[0].href).toBe(href);
      expect(state.items[0].label).toBe(label);
    }
  });

  it('biến thể hoa/thường, khoảng trắng thừa, gạch chéo vẫn khớp từ điển', () => {
    expect(displayMenuLabel('  QUAN   LY   VAI TRO ')).toBe('Quản lý vai trò');
    expect(displayMenuLabel('Khoa/Phong')).toBe('Khoa / Phòng');
    expect(displayMenuLabel('menu he thong')).toBe('Menu hệ thống');
    expect(displayMenuLabel('Thong bao he thong')).toBe('Thông báo hệ thống');
    // Dấu một phần vẫn chuẩn hóa đủ dấu qua từ điển.
    expect(displayMenuLabel('Quản ly vai tro')).toBe('Quản lý vai trò');
  });

  it('tên đã có dấu (tùy biến quản trị) giữ nguyên, không bị ghi đè theo href', () => {
    const state = buildDynamicMenu([
      node({
        id: 'custom',
        name: 'Phân quyền theo khoa lâm sàng',
        urlAddress: '/Role/Index',
      }),
    ]);
    expect(state.items[0].label).toBe('Phân quyền theo khoa lâm sàng');
    expect(state.items[0].href).toBe('/to-chuc/vai-tro');
  });

  it('nhóm không dấu ngoài từ điển giữ nguyên (không đoán), lá lạ không đích vẫn bị tỉa', () => {
    const state = buildDynamicMenu([
      node({
        id: 'g-x',
        name: 'Nhom rieng cua benh vien X',
        ChildNodes: [
          node({
            id: 'ok',
            parentId: 'g-x',
            name: 'Vai tro',
            urlAddress: '/Role/Index',
          }),
          node({
            id: 'bad',
            parentId: 'g-x',
            name: 'Trang la',
            urlAddress: '/KhongCo/Index',
          }),
        ],
      }),
    ]);
    expect(state.kind).toBe('authorized');
    expect(state.items[0].label).toBe('Nhom rieng cua benh vien X');
    expect(flatten(state.items).map((i) => i.label)).toEqual([
      'Nhom rieng cua benh vien X',
      'Vai trò',
    ]);
    expect(state.unmappedCount).toBe(1);
  });

  it('DynamicMenuNav mẫu 3 áp helper khi render (initialState/SSR cũng có dấu), không sửa Shell', () => {
    const nav = readFileSync(
      join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
      'utf8',
    );
    // Mẫu 3: render không gọi thẳng displayMenuLabel nữa mà qua
    // menuDisplayLabel ở component — helper này tra bảng chuẩn hóa
    // 3 nhãn nhóm gốc DB thiếu dấu ngoài từ điển lib trước, còn lại
    // vẫn ủy quyền displayMenuLabel(label, href) như dot-3040.
    // Khóa cả chuỗi ủy quyền để không mất dấu khi đổi lớp hiển thị.
    expect(
      nav.match(/menuDisplayLabel\(item\.label, item\.href\)/g),
    ).toHaveLength(2);
    expect(nav).toContain(
      'MENU_GROUP_LABEL_OVERRIDES[key] ?? displayMenuLabel(label, href)',
    );
    expect(nav).toContain("'co so du lieu': 'Cơ sở dữ liệu'");
    expect(nav).toContain(
      "'cong cu bao hiem y te': 'Công cụ bảo hiểm y tế'",
    );
    expect(nav).toContain("'bao cao quan ly': 'Báo cáo quản lý'");
    expect(nav).not.toContain('{item.label}');
  });
});
