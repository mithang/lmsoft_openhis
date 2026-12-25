import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2569 (review90 X-21 residual ngoài Shell): khung ModuleButton
 * inconclusive live r87 (chưa chọn menu nên bảng chưa render) + aria/
 * focus/status còn lại. Audit tĩnh tại base d15015e77 (quét toàn src
 * trừ Shell.tsx): contrast chữ thường đã sạch (0 text-*-300/400,
 * slate-500 4,76:1 trên trắng), khung overflow-x đã region đủ
 * (dot-2556); residual thật còn:
 *  - ModuleButtonClient: 3 nút dòng Sửa/Xóa/Ủy quyền lặp mọi dòng
 *    không tên phân biệt (WCAG 2.4.4/4.1.2), 4 lỗi bg-red-50 không
 *    role="alert" + 2 "Đang tải" không role="status" (4.1.3), Tên/Mã
 *    có dấu * nhưng không required, danh sách checkbox cơ sở
 *    overflow-y-auto không fieldset/legend/region, nhãn ~20px +
 *    checkbox mặc định 16px (<24px, 2.5.8).
 *  - 3 tablist (CommonLibraryTabs, CombinationClient, WardBedClient)
 *    role="tab" nhưng không id/aria-controls/tabpanel, không roving
 *    tabIndex, không phím Arrow/Home/End (APG tabs pattern).
 *  - RoleUsersPanel: ul overflow-y-auto chỉ chữ, không phần tử
 *    focusable bên trong nên bàn phím không cuộn được; lỗi/tải
 *    không role alert/status.
 *  - UserSelectorDialog: aria-modal nhưng Tab thoát ra nền (không
 *    focus trap), đóng không trả focus về nút mở; lỗi/tải không
 *    role; checkbox 16px.
 *  - ItemsDataByType: role="tree/treeitem" không aria-level, không
 *    phím ArrowUp/Down/Home/End; lỗi/tải không role.
 * Senior tự approve: mẫu APG/WCAG 2.2 AA như dot-2542/2552/2556,
 * nhãn lấy nguyên văn heading/nhãn sẵn có, không đổi nghiệp vụ/flow/
 * nhãn nhìn thấy. Residual giữ nguyên: Shell.tsx (parent), live
 * desktop/mobile + screen-reader toàn trang (web-checker), X-21
 * giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const MODULE_BUTTON = 'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx';
const COMMON_LIBRARY = 'src/components/CommonLibraryTabs.tsx';
const COMBINATION = 'src/app/to-chuc/to-hop/CombinationClient.tsx';
const WARD_BED = 'src/components/WardBedClient.tsx';
const ROLE_USERS = 'src/app/to-chuc/vai-tro/RoleUsersPanel.tsx';
const USER_DIALOG = 'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx';
const ITEMS_TREE = 'src/components/ItemsDataByType.tsx';

describe('dot2569 X-21 ModuleButton khung inconclusive + aria dòng/form', () => {
  const src = read(MODULE_BUTTON);

  it('khung bảng giữ region có tên + caption + th scope (chứng minh tĩnh thay live chưa chọn menu)', () => {
    expect(src).toContain('role="region" aria-label="Bảng Nút chức năng (cuộn ngang)"');
    expect(src).toContain('<caption className="sr-only">Nút chức năng</caption>');
    expect(src).toContain('<th scope="col"');
  });

  it('3 nút dòng có aria-label phân biệt theo tên/mã nút', () => {
    expect(src).toContain('aria-label={`Sửa nút ${row.name} (${row.code})`}');
    expect(src).toContain('aria-label={`Xóa nút ${row.name} (${row.code})`}');
    expect(src).toContain('aria-label={`Ủy quyền cơ sở cho nút ${row.name} (${row.code})`}');
  });

  it('lỗi role=alert, đang tải role=status', () => {
    expect(src.match(/role="alert"/g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(src.match(/role="status"/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it('Tên/Mã required; checkbox cơ sở fieldset/legend + region cuộn + target ≥24px', () => {
    expect(src.match(/\brequired\b/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(src).toContain('<fieldset');
    expect(src).toContain('<legend');
    expect(src).toContain('role="region" aria-label="Danh sách cơ sở được ủy quyền (cuộn dọc)"');
    expect(src).toContain('min-h-[36px]');
    expect(src).toContain('className="h-6 w-6 shrink-0"');
  });
});

describe('dot2569 X-21 tabs pattern đủ id/controls/panel/roving/phím', () => {
  it.each([
    [COMMON_LIBRARY, 'common-library-tab-', 'common-library-panel'],
    [COMBINATION, 'combination-tab-', 'combination-panel'],
    [WARD_BED, 'ward-bed-tab-', 'ward-bed-panel-giuong'], // dot-2643: panel riêng từng tab
  ])('%s', (rel, tabPrefix, panelId) => {
    const src = read(rel);
    expect(src.includes(`id={\`${tabPrefix}`) || src.includes(`id="${tabPrefix}`)).toBe(true);
    expect(src).toContain(`aria-controls="${panelId}"`);
    expect(src).toContain(`id="${panelId}"`);
    expect(src).toContain('role="tabpanel"');
    expect(src).toContain('aria-labelledby=');
    // roving tabindex: tab chọn 0, tab còn lại -1
    expect(src).toMatch(/tabIndex=\{[^}]*\? 0 : -1\}/);
    for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
      expect(src, `${rel} ${key}`).toContain(key);
    }
  });
});

describe('dot2569 X-21 khung cuộn chỉ-chữ + dialog modal + cây', () => {
  it('RoleUsersPanel ul cuộn dọc tới được bằng bàn phím + alert/status', () => {
    const src = read(ROLE_USERS);
    expect(src).toContain('tabIndex={0}');
    expect(src).toContain('role="region"');
    expect(src).toContain('aria-label="Danh sách người dùng đang gán vai trò (cuộn dọc)"');
    expect(src).toContain('role="alert"');
    expect(src).toContain('role="status"');
  });

  it('UserSelectorDialog focus trap Tab + trả focus + alert/status + checkbox 24px', () => {
    const src = read(USER_DIALOG);
    expect(src).toContain("e.key === 'Tab'");
    expect(src).toContain('previouslyFocused');
    expect(src).toContain('role="alert"');
    expect(src).toContain('role="status"');
    expect(src).toContain('className="h-6 w-6 shrink-0"');
    expect(src).not.toContain('className="h-4 w-4"');
  });

  it('ItemsDataByType treeitem aria-level + phím mũi tên + alert/status', () => {
    const src = read(ITEMS_TREE);
    expect(src).toContain('aria-level={depth + 1}');
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      expect(src, key).toContain(key);
    }
    expect(src).toContain('role="alert"');
    expect(src).toContain('role="status"');
  });
});
