import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2752 (review137 X-21 board/announcer/aria, slice2): residual
 * sau dot-2746 (phân trang Role/BaseCrud) — ReportClient +
 * ConsultClient là 2 board tìm kiếm còn sót cùng họ defect:
 * nút Tìm disabled={loading/deptLoading} không id/không
 * aria-controls, board kết quả (cây báo cáo <ul> trần / vùng
 * cuộn khoa) không id nên không đích controls; bấm Tìm bằng
 * bàn phím thì nút đang focus bị disabled suốt chu kỳ tải,
 * focus rơi BODY, tải xong không ai trả (WCAG 2.4.3/4.1.2).
 * Consult thêm nút "Tải lại" trong nhánh lỗi khoa: bấm là
 * deptLoading xóa nhánh lỗi, nút unmount, focus rơi BODY;
 * tải lại lỗi tiếp thì nút hiện lại nhưng focus không về.
 * Nhãn đếm dot-2741 cố ý không aria-live (loading role=status
 * + lỗi role=alert đã announce) nên không thêm announcer trùng.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG focus management vùng
 * kết quả bất đồng bộ (aria-controls tới vùng luôn mounted,
 * trả focus chỉ khi đã rơi BODY), GOV.UK/NHS persistent status,
 * tiền lệ portal StaffClient dot-2731, board tra cứu dot-2718,
 * phân trang dot-2740/2746 (pending {gốc, kề} + armed gate theo
 * chu kỳ loading thật, đích gốc enabled -> kề enabled -> panel).
 * Senior UI/UX tự approve (quy trình 6 bước): board bọc region
 * tabIndex={-1} luôn mounted quanh loading/rỗng/lỗi/kết quả để
 * aria-controls không treo IDREF + aria-busy theo loading;
 * Tìm ghi pending {nút Tìm, panel}, Tải lại Consult ghi
 * {nút Tải lại, nút Tìm} (thành công nút Tải lại biến mất ->
 * về nút Tìm; lỗi tiếp -> về nút Tải lại); đổi loại báo cáo
 * (select không disabled, focus còn nguyên) và reload sau
 * thao tác dòng không ghi pending nên không cướp focus.
 * Không đổi nhãn/flow/nghiệp vụ/API/payload. X-21 giữ PARTIAL,
 * ma trận không tự promote (chưa live-check sau sửa).
 * Residual: dot-2692 test FAIL 2/8 pre-existing là test stale
 * (parent fix r128-r130 đổi aria-expanded động thành {false}
 * vì form thay lưới nên nút chỉ mounted khi đóng) — không sửa
 * trong slice này; Report reload sau Bật/Xóa dòng làm cây
 * unmount, focus nút dòng vẫn rơi BODY (họ thao tác dòng,
 * ngoài phạm vi board-search slice này).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const report = () => read('src/app/he-thong/bao-cao/ReportClient.tsx');
const consult = () => read('src/app/he-thong/tu-van/ConsultClient.tsx');

describe('dot-2752 X-21 ReportClient board tìm kiếm', () => {
  it('board cây luôn mounted: region id + tabIndex -1 + aria-busy, bọc cả loading/rỗng/cây', () => {
    const src = report();
    expect(src).toContain('id="report-tree-panel"');
    expect(src).toContain('role="region"');
    expect(src).toContain('aria-label="Danh sách báo cáo"');
    expect(src).toContain('aria-busy={loading}');
    // Panel mở trước nhánh loading và đóng sau cây.
    const panelIdx = src.indexOf('id="report-tree-panel"');
    const loadingIdx = src.indexOf('Đang tải cây báo cáo…');
    expect(panelIdx).toBeGreaterThan(-1);
    expect(panelIdx).toBeLessThan(loadingIdx);
  });

  it('nút Tìm có id + aria-controls tới board, ghi pending gốc/panel khi submit', () => {
    const src = report();
    expect(src).toContain('id="report-search-btn"');
    expect(src).toContain('aria-controls="report-tree-panel"');
    expect(src).toContain(
      "searchFocusRef.current = { id: 'report-search-btn', fallbackId: 'report-tree-panel' };",
    );
    expect(src).toContain('disabled={loading}');
  });

  it('trả focus sau chu kỳ loading thật, chỉ khi focus rơi BODY, gốc -> panel', () => {
    const src = report();
    expect(src).toContain(
      'const searchFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);',
    );
    expect(src).toContain('const searchFocusArmedRef = useRef(false);');
    expect(src).toContain('searchFocusArmedRef.current = true;');
    expect(src).toContain('if (!searchFocusArmedRef.current) return;');
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain('if (origin && !origin.disabled) origin.focus();');
    expect(src).toContain("document.getElementById('report-tree-panel')?.focus();");
  });
});

describe('dot-2752 X-21 ConsultClient board khoa', () => {
  it('board khoa luôn mounted: region id + tabIndex -1 + aria-busy, bọc loading/lỗi/rỗng/lưới', () => {
    const src = consult();
    expect(src).toContain('id="consult-dept-panel"');
    expect(src).toContain('aria-label="Danh sách khoa tư vấn"');
    expect(src).toContain('aria-busy={deptLoading}');
    const panelIdx = src.indexOf('id="consult-dept-panel"');
    const loadingIdx = src.indexOf('Đang tải danh sách khoa…');
    expect(panelIdx).toBeGreaterThan(-1);
    expect(panelIdx).toBeLessThan(loadingIdx);
  });

  it('nút Tìm + Tải lại có id + aria-controls tới board, ghi pending đúng cặp', () => {
    const src = consult();
    expect(src).toContain('id="consult-dept-search-btn"');
    expect(src).toContain('id="consult-dept-retry-btn"');
    expect(src.match(/aria-controls="consult-dept-panel"/g)).toHaveLength(2);
    expect(src).toContain(
      "deptFocusRef.current = { id: 'consult-dept-search-btn', fallbackId: 'consult-dept-panel' };",
    );
    expect(src).toContain(
      "deptFocusRef.current = { id: 'consult-dept-retry-btn', fallbackId: 'consult-dept-search-btn' };",
    );
    expect(src).toContain('disabled={deptLoading}');
  });

  it('trả focus sau chu kỳ deptLoading thật, chỉ khi BODY, gốc -> kề -> panel', () => {
    const src = consult();
    expect(src).toContain(
      'const deptFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);',
    );
    expect(src).toContain('const deptFocusArmedRef = useRef(false);');
    expect(src).toContain('deptFocusArmedRef.current = true;');
    expect(src).toContain('if (!deptFocusArmedRef.current) return;');
    expect(src).toContain('document.activeElement === document.body');
    expect(src).toContain('if (origin && !origin.disabled) origin.focus();');
    expect(src).toContain('else if (sibling && !sibling.disabled) sibling.focus();');
    expect(src).toContain("document.getElementById('consult-dept-panel')?.focus();");
  });
});
