import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3044 union verify: merge dot-3041 (thu gọn nav mobile +
 * banner menu chưa hiển thị) vào nền đã có dot-3040 (nhãn menu
 * tiếng Việt có dấu qua displayMenuLabel) từng lấy nguyên bản
 * dot-3041 của DynamicMenuNav, làm rơi phần dot-3040 ở
 * component (import + 2 điểm render + ghi chú) trong khi lib
 * dynamic-menu.ts vẫn còn — test dot3040 đỏ 1/14 trước khi sửa.
 * dot-3042 không chạm DynamicMenuNav. Khóa test này: hai tính
 * năng phải cùng tồn tại trong component, không bên nào bị
 * union nuốt mất lần nữa; hợp đồng cũ (pinned/active/aria)
 * giữ nguyên.
 */

const appRoot = join(__dirname, '..', '..');
const nav = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);

describe('dot-3044 union: dot-3040 có dấu + dot-3041 mobile cùng tồn tại', () => {
  it('dot-3040: nhãn render qua displayMenuLabel ở cả link và tiêu đề nhóm', () => {
    expect(nav).toContain('  displayMenuLabel,\n');
    const sites = nav.match(/\{displayMenuLabel\(item\.label, item\.href\)\}/g) ?? [];
    expect(sites.length).toBe(2);
    // Không còn điểm render nhãn thô (initialState/SSR sẽ lộ
    // tên Sys_Module không dấu như "Menu he thong").
    expect(nav).not.toContain('{item.label}');
  });

  it('dot-3041: thu gọn mobile mặc định + nút mở/đóng có dấu vẫn nguyên', () => {
    expect(nav).toContain('const [mobileOpen, setMobileOpen] = useState(false)');
    expect(nav).toContain("'hidden lg:flex lg:flex-col lg:gap-3'");
    expect(nav).toContain("mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'");
    expect(nav).toContain('aria-expanded={mobileOpen}');
    expect(nav).toContain('aria-controls={MENU_PANEL_ID}');
  });

  it('dot-3041: banner authorized một phần thu gọn, fallback giữ alert', () => {
    expect(nav).toContain("state.kind === 'authorized' && state.message && hiddenCount > 0");
    expect(nav).toContain('Có {hiddenCount} mục menu chưa hiển thị được.');
    expect(nav).toContain("role={loading ? 'status' : 'alert'}");
    expect(nav).not.toContain('localStorage');
  });

  it('hợp đồng cũ không đổi: pinned, active duy nhất, aria-current, skeleton', () => {
    expect(nav).toContain('pinnedNavItems(state)');
    expect(nav).toContain('activeMenuItem(items, pathname)');
    expect(nav).toContain("aria-current={active ? 'page' : undefined}");
    expect(nav).toContain('his-skeleton');
    expect(nav).toContain('aria-label="Điều hướng chính Base HOSP"');
  });
});
