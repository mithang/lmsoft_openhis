import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3397 slice 4/6 vòng 9 web-base-web — premium ocean bảng/form/CRUD
 * họ F3–F7 (workflow 6 bước: Planning rà họ F3 cơ sở/ứng dụng, F4 thuốc,
 * F5 danh mục nền, F6 cấu hình, F7 phục hồi/thu phí; Review senior tự
 * approve giữ palette xanh biển + trắng sạch nghiêm túc, chỉ sửa
 * component bảng/form dùng chung và trang danh mục, không Shell/
 * globals phần shell, không trang chủ/đăng nhập; Development dưới đây;
 * Testing targeted này; Review đối chiếu không đổi logic/API/route/
 * data-testid cũ; Publishing để parent hợp nhất).
 * Lỗ hổng trước đây: CatalogClient/FormulationUsageLink/OrgsClient/
 * SystemAppsClient/AppOrgAuthClient lỗi tải là ngõ cụt không thử lại,
 * viền ô nhập #A9C6D8 và slate-300 dưới chuẩn nhận diện, nút phân
 * trang tắt mờ opacity-40 khó đọc, nhãn ứng dụng min-w-64 tràn điện
 * thoại hẹp, đếm dòng không aria-live, phân trang không phải nav có
 * nhãn, liên kết "Xem" không ngữ cảnh mã cho trình đọc màn hình.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const formulation = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const orgs = read('src/components/OrgsClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');
const appOrgAuth = read('src/components/AppOrgAuthClient.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const chargeFee = read('src/components/ChargeFeeBrowse.tsx');
const scoped = [catalog, formulation, orgs, apps, appOrgAuth, serverPaged, chargeFee];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3397 tương phản mẫu 3 F3–F7 (cập nhật vòng 36 S1)', () => {
  it('viền điều khiển và chữ phụ đạt AA, hết viền nhạt/slate trong phạm vi', () => {
    expect(contrast('#768692', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#4c6272', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#4c6272', '#f0f4f5')).toBeGreaterThanOrEqual(4.5);
    for (const src of scoped) {
      expect(src).not.toContain('#A9C6D8');
      expect(src).not.toContain('border-slate-300');
      expect(src).not.toContain('disabled:opacity-40');
    }
    // Vòng 37 đã chuyển CatalogClient sang mẫu 3 như ba component
    // còn lại: viền điều khiển #768692 (vòng 38 S4 bỏ khóa defect).
    expect(catalog).toContain('border border-[#768692] bg-white');
    expect(catalog).not.toContain('var(--his-ocean-');
    expect(appOrgAuth).toContain('border-[#768692]');
    expect(orgs).toContain('border-[#768692]');
    expect(apps).toContain('border-[#768692]');
  });

  it('nút tắt vẫn đọc được bằng màu chữ phụ trên nền xám nhạt', () => {
    expect(catalog).toContain('aria-disabled:text-[#4c6272]');
    expect(appOrgAuth).toContain('aria-disabled:text-[#4c6272]');
    expect(appOrgAuth).not.toContain('disabled:opacity-50');
  });
});

describe('dot-3397 trạng thái rỗng/lỗi/tải', () => {
  it('mọi danh mục F3–F5 lỗi đều thử tải lại tại chỗ, tiếng Việt có dấu', () => {
    expect(catalog).toContain('onRetry={() => setReloadSeq((n) => n + 1)}');
    expect(formulation).toContain('onRetry={() => setReloadSeq((n) => n + 1)}');
    expect(orgs).toContain('data-testid="orgs-retry"');
    expect(apps).toContain('data-testid="apps-retry"');
    expect(appOrgAuth).toContain('data-testid="app-org-auth-retry"');
    for (const src of [orgs, apps, appOrgAuth]) expect(src).toContain('Thử tải lại');
  });

  it('đang tải có spinner + role status, rỗng có khung tint và role status', () => {
    for (const src of [orgs, apps, appOrgAuth]) {
      expect(src).toContain('his-crud-spinner');
      expect(src).toContain('aria-live="polite"');
    }
    expect(formulation).toContain('data-testid="lien-he-empty" role="status"');
    expect(appOrgAuth).toContain('data-testid="app-org-auth-empty" role="status"');
    expect(catalog).toContain("emptyTitle={query.trim() ? 'Không tìm thấy dòng nào' : emptyTitle}");
    expect(catalog).toContain('Xóa từ khóa');
  });

  it('đếm dòng aria-live, vùng kết quả aria-busy khi tải', () => {
    expect(catalog).toContain('role="status" aria-live="polite"');
    expect(serverPaged).toContain('aria-busy={loading || undefined}');
    expect(chargeFee).toContain('aria-busy={loading || undefined}');
    expect(appOrgAuth).toContain('aria-busy={busy || undefined}');
  });
});

describe('dot-3397 mobile và điều hướng bảng', () => {
  it('ô chọn/tìm co theo màn hình hẹp, nút hành động giãn đều trên điện thoại', () => {
    expect(appOrgAuth).toContain('w-full min-w-0 grow');
    expect(appOrgAuth).not.toContain('flex min-w-64');
    expect(appOrgAuth).toContain('flex-1 items-center justify-center');
    expect(appOrgAuth).toContain('sm:flex-none');
    expect(orgs).toContain('his-crud-scroll min-w-0 max-w-none overflow-x-auto'); // vòng 69 S2: bỏ max-w-full mâu thuẫn w-full
    expect(apps).toContain('his-crud-scroll min-w-0 max-w-none overflow-x-auto'); // vòng 69 S2: bỏ max-w-full mâu thuẫn w-full
  });

  it('phân trang là nav có nhãn tiếng Việt, liên kết chi tiết có mã ngữ cảnh', () => {
    expect(catalog).toContain('<nav aria-label={`Phân trang ${caption}`}');
    expect(serverPaged).toContain('<nav aria-label={`Phân trang ${caption}`}');
    expect(chargeFee).toContain('<nav aria-label="Phân trang nhóm thu phí"');
    expect(serverPaged).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
  });

  it('không đụng Shell/trang chủ/đăng nhập trong các tệp phạm vi', () => {
    for (const src of scoped) {
      expect(src).not.toContain('his-sidebar');
      expect(src).not.toContain('his-login');
      expect(src).not.toContain('his-home-hero');
    }
  });
});
