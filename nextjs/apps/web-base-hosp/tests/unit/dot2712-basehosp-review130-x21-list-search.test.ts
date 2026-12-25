import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2712 (review130 X-21, slice4): CatalogClient / OrgsClient /
 * SystemAppsClient / UsersClient — họ danh sách + tìm kiếm chung
 * dot-2705 cố ý tránh (OrganizeLookup/Combination/Gzyb đã làm).
 * Khuyết tật gốc: ô tìm Catalog/Orgs/Apps nằm trong div trần,
 * không search landmark, Enter không submit; ô tìm/bộ lọc/phân
 * trang không aria-controls tới lưới đích (lưới Catalog/Users
 * không id, không region cuộn bàn phím); dòng đếm hiện hữu là
 * aria-live chứa cả từ khóa nên screen reader đọc lại từng ký tự
 * gõ (Catalog/Orgs/Apps) và trùng live với dòng trang
 * (Catalog/Users); chọn dòng/chi tiết không announcer; nút phân
 * trang Catalog disabled ở trang biên làm focus rơi BODY; riêng
 * Users mỗi lần tìm/lọc/sắp xếp/đổi trang đều setRows(null) tháo
 * toàn bộ form+lưới nên focus rơi BODY và không trả lại; đóng
 * chi tiết Orgs/Apps khi dòng đang chọn đã bị lọc khỏi lưới thì
 * nút đích không còn mounted, focus cũng rơi BODY.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG search landmark + form
 * submit native, GOV.UK/NHS persistent status announcer (một
 * announcer sr-only thường trực báo đếm/trang/chọn, dòng đếm
 * hiện hữu bỏ live để không đọc trùng/từng ký tự), tiền lệ
 * portal dot-2655/2658/2664/2698/2705. Senior UI/UX tự approve
 * (quy trình 6 bước): aria-controls chỉ tới lưới luôn mounted
 * trong nhánh thành công; focus chỉ trả khi đã rơi về BODY
 * (không cướp focus), fallback nút kề ở trang biên / ô tìm khi
 * nút dòng đã bị lọc; không aria-expanded giả cho ô tìm/select
 * native. Không đổi nhãn/flow/nghiệp vụ/API/payload.
 * Registry live docs/x21-live-coverage.md giữ nguyên 0/136 —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL, ma trận
 * 423/461 không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const catalog = () => read('src/components/CatalogClient.tsx');
const orgs = () => read('src/components/OrgsClient.tsx');
const apps = () => read('src/components/SystemAppsClient.tsx');
const users = () =>
  read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');

describe('dot-2712 X-21 Catalog/Orgs/Apps/Users list-search', () => {
  it('Catalog: form search landmark + controls lưới region + announcer đếm/trang/chọn', () => {
    const src = catalog();
    expect(src).toContain('role="search"');
    expect(src).toContain('aria-label={`Tìm kiếm ${caption}`}');
    expect(src).toContain('id={`${testId}-grid-panel`}');
    expect(src).toContain('role="region"');
    // ô tìm + 2 nút phân trang cùng controls lưới luôn mounted
    expect(src.match(/aria-controls=\{`\$\{testId\}-grid-panel`\}/g))
      .toHaveLength(3);
    // một announcer thường trực; đếm/trang hiện hữu không live trùng
    expect(src.match(/className="sr-only" role="status"/g)).toHaveLength(1);
    expect(src).not.toContain('data-testid={`${testId}-count`} aria-live');
    expect(src).not.toContain('<span aria-live="polite">Trang {safePage}');
    expect(src).toContain('Đã chọn ${rowIdentity(selectedRow)}');
  });

  it('Catalog: phân trang trang biên trả focus nút kề khi rơi về BODY', () => {
    const src = catalog();
    expect(src).toContain('id={`${testId}-prev`}');
    expect(src).toContain('id={`${testId}-next`}');
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain('fallbackId: `${testId}-next`');
    expect(src).toContain('fallbackId: `${testId}-prev`');
  });

  it('Orgs: form search landmark + controls lưới + announcer đếm/chi tiết + đóng fallback ô tìm', () => {
    const src = orgs();
    expect(src).toContain('role="search"');
    expect(src).toContain('aria-label="Tìm kiếm cơ sở y tế"');
    expect(src).toContain('id="orgs-grid-panel"');
    expect(src).toContain('aria-controls="orgs-grid-panel"');
    expect(src.match(/className="sr-only" role="status"/g)).toHaveLength(1);
    expect(src).not.toContain('data-testid="orgs-count" aria-live');
    expect(src).toContain('Đang xem chi tiết cơ sở');
    expect(src).toContain('id="orgs-search-input"');
    expect(src).toContain("?? document.getElementById('orgs-search-input')");
  });

  it('SystemApps: form search landmark + controls lưới + announcer đếm/chi tiết + đóng fallback ô tìm', () => {
    const src = apps();
    expect(src).toContain('role="search"');
    expect(src).toContain('aria-label="Tìm kiếm ứng dụng hệ thống"');
    expect(src).toContain('id="apps-grid-panel"');
    expect(src).toContain('aria-controls="apps-grid-panel"');
    expect(src.match(/className="sr-only" role="status"/g)).toHaveLength(1);
    expect(src).not.toContain('data-testid="apps-count" aria-live');
    expect(src).toContain('Đang xem chi tiết ứng dụng');
    expect(src).toContain('id="apps-search-input"');
    expect(src).toContain("?? document.getElementById('apps-search-input')");
  });

  it('Users: mọi điều khiển controls lưới region + một announcer đếm/trang', () => {
    const src = users();
    expect(src).toContain('id="nguoi-dung-grid-panel"');
    expect(src).toContain('role="region"');
    // keyword + khoa + tìm + sắp xếp + cỡ trang + 2 phân trang
    expect(src.match(/aria-controls="nguoi-dung-grid-panel"/g))
      .toHaveLength(7);
    expect(src.match(/className="sr-only" role="status"/g)).toHaveLength(1);
    expect(src).not.toContain('data-testid="nguoi-dung-count" aria-live');
    expect(src).not.toContain('<span aria-live="polite">Trang {page}');
  });

  it('Users: tải lại tháo form/lưới xong trả focus điều khiển gốc khi rơi về BODY', () => {
    const src = users();
    for (const id of [
      'nguoi-dung-search-input',
      'nguoi-dung-dept-select',
      'nguoi-dung-search-button',
      'nguoi-dung-sort-button',
      'nguoi-dung-pagesize-select',
      'nguoi-dung-prev',
      'nguoi-dung-next',
    ]) {
      expect(src).toContain(`id="${id}"`);
    }
    expect(src).toContain('focusReturnRef');
    expect(src).toContain('document.activeElement === document.body');
    // trang biên: nút phân trang disabled sau tải -> fallback nút kề
    expect(src).toContain("fallbackId: 'nguoi-dung-next'");
    expect(src).toContain("fallbackId: 'nguoi-dung-prev'");
  });
});
