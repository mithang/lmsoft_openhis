import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 13 slice S3 (thay thế S3b) web-base-web — họ F3 cơ sở và
 * ứng dụng, hỗ trợ đợt kiểm tra trực tiếp L2 (LC-024 đến LC-039).
 * Quy trình sáu bước ghi ở docs/round13-s3-workflow.md.
 * Phát hiện chính: test dot-3403 (vòng 10) đỏ 6/9 trên nền
 * fcb9e9ebb vì các cải tiến F3 (nút xóa từ khóa, rỗng thật khác
 * rỗng do lọc, vùng bảng focus được, nhãn basis chống tràn,
 * .his-input, ring focus ocean) đã mất khi hợp nhất các vòng
 * sau; slice này khôi phục chúng, hòa giải với dot-3418 (ring
 * accent cho ô nhập, đỏ chỉ cho lỗi/phá hủy), không đổi
 * logic/API/route/form-binding/testid cũ.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const pages = {
  coSo: read('src/app/co-so/page.tsx'),
  coSoChiTiet: read('src/app/co-so/chi-tiet/page.tsx'),
  coSoUngDung: read('src/app/co-so/ung-dung/page.tsx'),
  ungDung: read('src/app/ung-dung/page.tsx'),
  ungDungCoSo: read('src/app/ung-dung/co-so/page.tsx'),
};
const clients = {
  orgs: read('src/components/OrgsClient.tsx'),
  topOrgs: read('src/components/TopOrgsClient.tsx'),
  systemApps: read('src/components/SystemAppsClient.tsx'),
  appOrgAuth: read('src/components/AppOrgAuthClient.tsx'),
};
const scope = [...Object.values(pages), ...Object.values(clients)].join('\n');

describe('vòng 13 S3 — ánh xạ L2 họ F3 LC-024 đến LC-039 còn nguyên', () => {
  it('cơ sở: lưới cấp cao nhất, cây quản trị, biểu mẫu và chi tiết (LC-024..029)', () => {
    // LC-024/027 Organize/Index + GetGridJson: lưới chỉ đọc cấp cao nhất.
    expect(clients.topOrgs).toContain("listAction: 'Organize_GetGridJson'");
    expect(clients.topOrgs).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(pages.coSo).toContain('<TopOrgsClient />');
    // LC-025/028/029 Form + GetFormJson + SubmitForm ở cây quản trị.
    for (const page of [pages.coSo, pages.coSoChiTiet]) {
      expect(page).toContain("listAction: 'Organize_GetTreeGridJson'");
      expect(page).toContain("formAction: 'Organize_GetFormJson'");
      expect(page).toContain("submitAction: 'Organize_SubmitForm'");
    }
    // LC-026 Organize/Details.
    expect(pages.coSoChiTiet).toContain('Chi tiết cơ sở');
  });

  it('ứng dụng và ủy quyền cơ sở (LC-030..039)', () => {
    // LC-030 GetAuthOrganizeList + LC-036 Organizes + LC-037 UpdateAuth.
    expect(clients.appOrgAuth).toContain("'Organize_GetAuthOrganizeList'");
    expect(clients.appOrgAuth).toContain("'Application_UpdateAuthOrganizeList'");
    expect(pages.ungDungCoSo).toContain('<AppOrgAuthClient />');
    // LC-031..035 Index/Form/GetGridJson/GetFormJson/SubmitForm.
    expect(pages.ungDung).toContain('<SystemAppsClient />');
    for (const page of [pages.ungDung, pages.ungDungCoSo, pages.coSoUngDung]) {
      expect(page).toContain("listAction: 'Application_GetGridJson'");
      expect(page).toContain("formAction: 'Application_GetFormJson'");
      expect(page).toContain("submitAction: 'Application_SubmitForm'");
      // LC-038/039 cấp và thu quyền mọi cơ sở.
      expect(page).toContain("action: 'Application_AuthAllOrganize'");
      expect(page).toContain("action: 'Application_AuthCancelAllOrganize'");
    }
    // LC-037/038/039 cũng có trong component ủy quyền từng cơ sở.
    expect(clients.appOrgAuth).toContain("'Application_AuthAllOrganize'");
    expect(clients.appOrgAuth).toContain("'Application_AuthCancelAllOrganize'");
  });
});

describe('vòng 13 S3 — mẫu 3, tiếng Việt có dấu, trợ năng (cập nhật vòng 38 S4)', () => {
  it('đầu trang trắng mẫu 3 mọi trang F3 gắn aria-labelledby tới tiêu đề h1', () => {
    const heroes: Array<[string, string]> = [
      [pages.coSo, 'co-so-tieu-de'],
      [pages.coSoChiTiet, 'co-so-chi-tiet-tieu-de'],
      [pages.coSoUngDung, 'co-so-ung-dung-tieu-de'],
      [pages.ungDung, 'ung-dung-tieu-de'],
      [pages.ungDungCoSo, 'ung-dung-co-so-tieu-de'],
    ];
    for (const [page, id] of heroes) {
      expect(page).toContain(`aria-labelledby="${id}"`);
      expect(page).toContain(`<h1 id="${id}"`);
      expect(page).toContain('border-t-4 border-t-[#003087] bg-white');
      expect(page).not.toContain('gradient');
      expect(page).not.toContain('var(--his-ocean-');
      expect(page).not.toContain('#073B5C');
      expect(page).not.toContain('#0A4D73');
    }
  });

  it('thẻ hướng dẫn trắng viền xám ở trang chi tiết và ứng dụng của cơ sở', () => {
    for (const page of [pages.coSoChiTiet, pages.coSoUngDung]) {
      expect(page).toContain('aria-label="Hướng dẫn sử dụng trang"');
      expect(page).toContain('overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none');
      expect(page).toContain('text-sm font-bold uppercase tracking-[0.14em] text-[#003087]');
    }
    expect(pages.coSoChiTiet).toContain('Phân biệt trạng thái rỗng');
    expect(pages.coSoUngDung).toContain('Thu quyền toàn bộ');
  });

  it('không teal/amber/cầu vồng, không CJK, placeholder có dấu', () => {
    expect(scope).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|teal|emerald|cyan|violet|purple|pink|fuchsia|indigo|lime|yellow|orange)-\d+/,
    );
    expect(scope).not.toMatch(/[぀-ヿ㐀-䶿一-鿿]/);
    expect(scope).not.toContain('\uFFFD');
    expect(pages.ungDung).toContain("placeholder: 'Vui lòng nhập tên ứng dụng'");
    expect(pages.ungDungCoSo).toContain(
      "placeholder: 'Vui lòng nhập địa chỉ máy chủ'",
    );
  });
});

describe('vòng 13 S3 — khôi phục trạng thái F3 đã mất (dot-3403 đỏ)', () => {
  it('rỗng thật khác rỗng do lọc, có nút xóa từ khóa ở cả ba component', () => {
    expect(clients.systemApps).toContain('Chưa có ứng dụng nào đang hoạt động');
    expect(clients.systemApps).toContain('data-testid="apps-clear-search"');
    expect(clients.orgs).toContain('Chưa có cơ sở nào');
    expect(clients.orgs).toContain('data-testid="orgs-clear-search"');
    expect(clients.appOrgAuth).toContain(
      'Không tìm thấy cơ sở nào khớp từ khóa hiện tại.',
    );
    expect(clients.appOrgAuth).toContain(
      'data-testid="app-org-auth-clear-search"',
    );
    for (const src of [clients.systemApps, clients.orgs, clients.appOrgAuth]) {
      expect(src).toContain('Xóa từ khóa');
      expect(src).toContain('Thử tải lại danh sách');
      expect(src).toContain('his-input min-h-[44px]');
      expect(src).toContain('type="search"');
    }
  });

  it('vùng bảng cuộn ngang focus được, nút chi tiết khai aria-expanded', () => {
    expect(clients.systemApps).toMatch(/data-testid="apps-table" tabIndex=\{0\}/);
    expect(clients.orgs).toMatch(/data-testid="orgs-table" tabIndex=\{0\}/);
    expect(clients.systemApps).toContain('aria-expanded={selectedId === r.appId}');
    expect(clients.systemApps).toContain("aria-controls={selectedId === r.appId ? 'app-detail-panel' : undefined}"); // vòng 40 S4: chỉ khi panel mở
    expect(clients.orgs).toContain("aria-controls={selected !== null && selected === r ? 'org-detail-panel' : undefined}"); // vòng 40 S4: chỉ khi panel mở
    expect(clients.appOrgAuth).toContain('overflow-y-auto overflow-x-hidden');
    expect(clients.appOrgAuth).not.toContain('min-w-64');
  });

  it('mọi nút trong ba component đích chạm 44px và ring focus ocean', () => {
    for (const src of [clients.systemApps, clients.orgs, clients.appOrgAuth]) {
      const buttons = src.match(/<button[\s\S]*?className="[^"]*"/g) ?? [];
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      for (const b of buttons) {
        expect(b).toContain('min-h-[44px]');
        // Vòng 36 S1: focus mẫu 3 một xanh #003087 (ring hoặc outline).
        expect(b).toMatch(/focus-visible:(?:ring|outline)-\[#003087\]/);
      }
    }
  });
});
