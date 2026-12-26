import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2811 (review146 X-21, slice4): residual họ focus chu kỳ bất
 * đồng bộ sau dot-2752/2758 (Report/Consult) trên 5 bề mặt chưa
 * phủ — nút kích hoạt tải/tra cứu/ghi/xóa/tải lại bị
 * disabled={busy} hoặc unmount cùng nhánh lỗi/loading nên focus
 * rơi BODY suốt chu kỳ, chu kỳ xong không ai trả (WCAG
 * 2.4.3/4.1.2/4.1.3):
 * - 3 màn chọn chỉ đọc ProductUnit/WardHead/Agri: nút Tải
 *   disabled={busy} không id/aria-controls, vùng kết quả không
 *   id/landmark tabIndex -1.
 * - MedicineBhyt: 4 nút Tra cứu/Tra hệ số disabled={busy!==''}
 *   không id/aria-controls, 4 panel là div trần không landmark.
 * - ProjectMx: Thêm/Xóa chi tiết/Xóa dự án disabled={busy} +
 *   2 nút Tải lại unmount khi bấm; thành công nút gốc biến mất
 *   thật (ứng viên rời danh sách, dòng Mx bị xóa, panel dự án
 *   đóng), lỗi nút hiện lại nhưng focus vẫn BODY.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ + GOV.UK/NHS persistent status, tiền lệ
 * portal dot-2731/2740/2746/2752/2758 (pending {gốc, kề} +
 * armed gate theo chu kỳ tải/ghi thật, chỉ trả khi focus đã rơi
 * BODY, gốc enabled -> kề enabled -> panel luôn mounted
 * tabIndex -1, aria-controls tới panel đích).
 * Senior UI/UX tự approve (quy trình 6 bước): mỗi bề mặt một
 * pending; id nút dòng ProjectMx theo xmdm (không theo chỉ số)
 * để thành công nút gốc biến mất thật -> về kề (ô từ khóa ứng
 * viên / select dự án), không nhảy sang nút của dòng kế tiếp;
 * pending ProjectMx chỉ ghi sau confirm (hủy confirm không cướp
 * focus), armed theo busy||loading||đang tải catalog; panel
 * MedicineBhyt aria-busy theo đúng chu kỳ của nó; không đổi
 * nhãn/flow/nghiệp vụ/API/payload/announcer hiện hữu. X-21 giữ
 * PARTIAL, không tự promote ma trận (chưa live-check sau sửa).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const productUnit = () =>
  read('src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx');
const wardHead = () =>
  read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx');
const agri = () =>
  read('src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx');
const bhyt = () => read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
const projectMx = () => read('src/app/to-chuc/du-an/ProjectMxClient.tsx');

describe('dot-2811 X-21 3 màn chọn chỉ đọc: nút Tải trả focus', () => {
  it.each([
    ['product-unit', productUnit],
    ['ward-head', wardHead],
    ['agri', agri],
  ] as const)('%s: nút Tải id/aria-controls, panel kết quả tabIndex -1, pending armed theo busy', (prefix, load) => {
    const src = load();
    expect(src).toContain(`id="${prefix}-load-btn"`);
    expect(src).toContain(`aria-controls="${prefix}-results"`);
    expect(src).toContain(`id="${prefix}-results"`);
    expect(src).toContain('tabIndex={-1}');
    expect(src).toContain(
      `pendingFocusRef.current = { id: '${prefix}-load-btn', fallbackId: '${prefix}-results' };`,
    );
    expect(src).toContain('if (busy) {');
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain('}, [busy]);');
  });
});

describe('dot-2811 X-21 MedicineBhyt: 4 panel tra cứu trả focus', () => {
  it('4 nút id/aria-controls + 4 panel landmark aria-busy theo chu kỳ', () => {
    const src = bhyt();
    for (const key of ['yb', 'xnh', 'name', 'coef']) {
      expect(src).toContain(`id="medicine-bhyt-${key}-search-btn"`);
      expect(src).toContain(`aria-controls="medicine-bhyt-${key}-panel"`);
      expect(src).toContain(`id="medicine-bhyt-${key}-panel"`);
      expect(src).toContain(`aria-labelledby="medicine-bhyt-${key}-title"`);
      expect(src).toContain(`aria-busy={busy === '${key}'}`);
    }
    expect(src.match(/tabIndex=\{-1\}/g)).toHaveLength(4);
  });

  it('run() ghi pending theo key trước setBusy, armed theo busy, chỉ trả khi BODY', () => {
    const src = bhyt();
    expect(src).toContain('pendingFocusRef.current = {');
    expect(src).toContain('id: `medicine-bhyt-${key}-search-btn`,');
    expect(src).toContain('fallbackId: `medicine-bhyt-${key}-panel`,');
    expect(src.indexOf('pendingFocusRef.current = {')).toBeLessThan(
      src.indexOf('setBusy(key);'),
    );
    expect(src).toContain("if (busy !== '') {");
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain('}, [busy]);');
  });
});

describe('dot-2811 X-21 ProjectMx: ghi/xóa/tải lại trả focus', () => {
  it('pending armed theo busy||loading||tải catalog, trả gốc -> kề -> section chỉ khi BODY', () => {
    const src = projectMx();
    expect(src).toContain('id="project-mx-section"');
    expect(src).toContain('tabIndex={-1}');
    expect(src).toContain('if (busy || loading || (!catalog && !catalogError)) {');
    expect(src).toContain('}, [busy, loading, catalog, catalogError]);');
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain(
      "document.getElementById('project-mx-section')?.focus();",
    );
  });

  it('Thêm/Xóa chi tiết id theo xmdm + aria-controls panel, pending sau confirm về kề', () => {
    const src = projectMx();
    expect(src).toContain('id={`project-mx-add-btn-${c.xmdm}`}');
    expect(src).toContain('id={`project-mx-remove-btn-${m.xmdm}`}');
    expect(src).toContain('id="project-mx-candidate-keyword"');
    // Thêm + Xóa chi tiết + Xóa dự án.
    expect(src.match(/aria-controls="project-mx-panel"/g)).toHaveLength(3);
    expect(src).toContain(
      "pendingFocusRef.current = { id: `project-mx-add-btn-${xmdm}`, fallbackId: 'project-mx-candidate-keyword' };",
    );
    expect(src).toContain(
      "pendingFocusRef.current = { id: `project-mx-remove-btn-${xmdm}`, fallbackId: 'project-mx-select' };",
    );
    // Hủy confirm không ghi pending: pending nằm sau confirm.
    expect(src.indexOf('project-mx-add-btn-${xmdm}')).toBeGreaterThan(
      src.indexOf('Thêm "${label}" vào gói mẫu'),
    );
    expect(src.indexOf('project-mx-remove-btn-${xmdm}')).toBeGreaterThan(
      src.indexOf('Xóa chi tiết ${xmdm} khỏi gói mẫu'),
    );
  });

  it('Xóa dự án + 2 nút Tải lại id/aria-controls/pending về kề', () => {
    const src = projectMx();
    expect(src).toContain('id="project-mx-delete-btn"');
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'project-mx-delete-btn', fallbackId: 'project-mx-select' };",
    );
    expect(src.indexOf("'project-mx-delete-btn'")).toBeGreaterThan(
      src.indexOf('Xóa dự án/gói mẫu ${data.detail.kmmc}'),
    );
    expect(src).toContain('id="project-mx-catalog-retry-btn"');
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'project-mx-catalog-retry-btn', fallbackId: 'project-mx-root-select' };",
    );
    expect(src).toContain('id="project-mx-retry-btn"');
    expect(src).toContain(
      "pendingFocusRef.current = { id: 'project-mx-retry-btn', fallbackId: 'project-mx-panel' };",
    );
    // 2 nút tải lại controls tới section luôn mounted.
    expect(src.match(/aria-controls="project-mx-section"/g)).toHaveLength(2);
  });
});
