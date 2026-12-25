import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2705 (review129 X-21, slice3): OrganizeLookup / Combination /
 * Gzyb — 3 màn tra cứu còn sót sau disclosure/select-panel
 * dot-2692/2698 (tránh AntibioticType/Role/UserSelectorDialog/
 * BaseCrudClient/ModuleButton/WardBed/Report/Users/Staff/Catalog).
 * Khuyết tật gốc: ô tìm kiếm/nút tìm/phân trang không khai
 * aria-controls tới lưới đích (lưới không id), vùng tìm kiếm không
 * phải search landmark (Enter xử lý tay thay form), mục cây cơ sở
 * không landmark gắn tiêu đề, trạng thái đã chọn/kết quả số thứ tự
 * là live region mount cùng nội dung (screen reader có thể bỏ lỡ
 * thông báo), chọn dòng hệ thống ở Combination không có trạng thái
 * pressed/announcer tới panel BHYT bên dưới, và nút phân trang/tìm
 * kiếm bị disabled lúc tải làm focus rơi về BODY không trả lại.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG search landmark + form
 * submit native, disclosure (aria-expanded chỉ cho nút thật sự mở
 * panel kết quả — Gzyb lấy số thứ tự; tab Combination giữ tab
 * pattern, chọn dòng dùng aria-pressed vì panel BHYT luôn hiện,
 * select native không gắn aria-expanded), GOV.UK/NHS persistent
 * status announcer; tiền lệ portal dot-2658/2661/2664/2698.
 * Senior UI/UX tự approve (quy trình 6 bước): aria-controls chỉ
 * khai khi panel đích đang mounted (IDREF không treo; lưới
 * Combination giữ id cả nhánh lỗi), announcer sr-only
 * role="status" thường trực không unmount theo trạng thái, focus
 * chỉ trả về nút mở khi focus đã rơi về BODY (không cướp focus
 * người dùng đã chuyển đi), fallback nút kề khi nút đích disabled
 * ở trang biên. Không đổi nhãn/flow/nghiệp vụ/API/payload.
 * Bài học dot-2692: aria-expanded dùng biểu thức boolean thật
 * (maxLsh !== null), không narrow null trong branch form.
 * Registry live docs/x21-live-coverage.md giữ nguyên 0/136 —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL, ma trận
 * 423/461 không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const org = () => read('src/app/to-chuc/OrganizeLookup.tsx');
const comb = () => read('src/app/to-chuc/to-hop/CombinationClient.tsx');
const gzyb = () =>
  read('src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx');

describe('dot-2705 X-21 OrganizeLookup/Combination/Gzyb search-panel', () => {
  it('OrganizeLookup: form search landmark + controls lưới + landmark cây + announcer thường trực', () => {
    const src = org();
    expect(src).toContain('role="search"');
    expect(src).toContain('aria-label="Tìm kiếm cơ sở"');
    expect(src).toContain('id="org-grid-panel"');
    // keyword + tìm + tải lại + phân trang cùng controls lưới luôn mounted
    expect(src.match(/aria-controls="org-grid-panel"/g)?.length).toBeGreaterThanOrEqual(4);
    expect(src).toContain('<section aria-labelledby="org-tree-heading"');
    expect(src).toContain('<h3 id="org-tree-heading"');
    // announcer thường trực, hộp trạng thái hiện hữu không còn live trùng
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã chọn cơ sở');
    expect(src).not.toContain('id="org-selected-status" role="status"');
  });

  it('OrganizeLookup: phân trang trả focus khi focus rơi về BODY, fallback nút kề', () => {
    const src = org();
    expect(src).toContain('id="org-grid-prev"');
    expect(src).toContain('id="org-grid-next"');
    expect(src).toContain('focusReturnRef');
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain("focusReturnRef.current = { id: 'org-grid-prev', fallbackId: 'org-grid-next' }");
  });

  it('Combination: search landmark 2 lưới, section labelledby, lưới giữ id cả nhánh lỗi', () => {
    const src = comb();
    expect(src.match(/role="search"/g)).toHaveLength(2);
    expect(src).toContain('aria-labelledby={`combination-system-heading-${tab.id}`}');
    expect(src).toContain('id={`combination-system-heading-${tab.id}`}');
    expect(src).toContain('aria-labelledby={`combination-yb-heading-${tab.id}`}');
    expect(src).toContain('id={`combination-yb-heading-${tab.id}`}');
    expect(src).not.toContain('aria-label={tab.systemTitle}');
    expect(src).not.toContain('aria-label={tab.ybTitle}');
    // Grid nhận id, cả nhánh lỗi lẫn vùng cuộn đều mang id đích
    expect(src).toContain('gridId');
    expect(src.match(/id=\{gridId\}/g)).toHaveLength(2);
    expect(src).toContain('gridId={`combination-system-grid-${tab.id}`}');
    expect(src).toContain('gridId={`combination-yb-grid-${tab.id}`}');
    expect(src).toContain('aria-controls={`combination-system-grid-${tab.id}`}');
    expect(src).toContain('aria-controls={`combination-yb-grid-${tab.id}`}');
  });

  it('Combination: chọn dòng pressed + controls panel BHYT + announcer, xóa chọn khi tải lại hệ thống', () => {
    const src = comb();
    expect(src).toContain('aria-pressed={selectedIndex === i}');
    expect(src).toContain('aria-controls={controlsId}');
    expect(src).toContain('id={`combination-yb-panel-${tab.id}`}');
    expect(src).toContain('controlsId={tab.ybAction ? `combination-yb-panel-${tab.id}` : undefined}');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('kết quả BHYT tương ứng hiện bên dưới');
    expect(src.match(/setSelectedSysIndex\(null\)/g)).toHaveLength(2);
    // panel BHYT luôn hiện: không gắn aria-expanded giả disclosure
    expect(src).not.toContain('aria-expanded=');
  });

  it('Combination: phân trang trả focus khi rơi về BODY', () => {
    const src = comb();
    expect(src).toContain('id={`combination-prev-${tab.id}`}');
    expect(src).toContain('id={`combination-next-${tab.id}`}');
    expect(src).toContain('document.activeElement === document.body');
  });

  it('Gzyb: select/tìm controls panel có điều kiện panel mounted + landmark panel', () => {
    const src = gzyb();
    expect(src).toContain(
      "aria-controls={isGzybCatalogueCode(tbname) ? 'gzyb-catalogue-panel' : undefined}",
    );
    // chỉ 2 nút phân trang trong panel (luôn mounted cùng panel) khai thẳng
    expect(src.match(/aria-controls="gzyb-catalogue-panel"/g)).toHaveLength(2);
    expect(src.match(/'gzyb-catalogue-panel' : undefined/g)?.length).toBeGreaterThanOrEqual(3);
    expect(src).toContain('id="gzyb-catalogue-panel"');
    expect(src).toContain('aria-label={`Dữ liệu');
  });

  it('Gzyb: announcer thường trực nạp danh mục + disclosure số thứ tự lớn nhất', () => {
    const src = gzyb();
    expect(src.match(/className="sr-only" role="status"/g)).toHaveLength(2);
    expect(src).toContain('Đã nạp ${records} bản ghi danh mục');
    expect(src).toContain('aria-expanded={maxLsh !== null}');
    expect(src).toContain(
      "aria-controls={maxLsh !== null ? 'gzyb-maxlsh-result' : undefined}",
    );
    expect(src).toContain('id="gzyb-maxlsh-result"');
    expect(src).toContain('Số thứ tự lớn nhất là ${maxLsh}');
  });

  it('Gzyb: tìm/phân trang/số thứ tự trả focus khi rơi về BODY', () => {
    const src = gzyb();
    expect(src).toContain('id="gzyb-search-button"');
    expect(src).toContain('id="gzyb-prev"');
    expect(src).toContain('id="gzyb-next"');
    expect(src).toContain('id="gzyb-maxlsh-button"');
    expect(src).toContain('document.activeElement === document.body');
  });
});
