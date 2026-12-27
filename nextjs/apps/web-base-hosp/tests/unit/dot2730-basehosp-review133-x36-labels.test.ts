import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2730 (review133 X-36, slice4): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho NoticeCenter, WardBedClient,
 * ModuleButtonClient — họ lưới/panel riêng chưa có
 * pagedCountStateLabel sau dot-2722 (Orgs/SystemApps/DutyDoctors;
 * tránh Users/Staff/Catalog đã làm dot-2709).
 *
 * Planning (rà docs/data-counts-matrix.md + grep
 * pagedCountStateLabel toàn portal): NoticeCenter nhãn
 * "N nhóm · hộp tin X" chỉ khi res tải xong, loading/lỗi trống
 * trơn trong aria-live (tải lại sau thành công còn giữ res cũ
 * suốt lúc tải); WardBedClient early-return loading/lỗi toàn
 * màn, nhãn "N khu bệnh · M bệnh nhân nội trú" (dot-2913 supersede:
 * bỏ "có giường", patients là mọi BN nội trú Sett trả) chỉ ở
 * branch thành công; ModuleButtonClient lưới nút theo menu
 * không nhãn đếm nào, loading/lỗi/rỗng chỉ có dòng trạng thái/
 * dòng rỗng trong bảng, chưa chọn menu (idle) không nói tổng
 * chưa xác định.
 *
 * Review (senior UI/UX tự approve): mẫu DataTables
 * processing/zeroRecords + GOV.UK/NHS status text như
 * dot-2687/2709/2722 — một dòng đếm bền vững phía trên branch
 * loading/lỗi/bảng, helper dùng chung pagedCountStateLabel
 * showPage:false (3 lưới không phân trang, không bịa đoạn
 * trang). Loading -> "Đang tải — chưa xác định tổng số …",
 * lỗi -> "Không tải được dữ liệu — chưa xác định …" (lỗi/loading
 * thắng total cũ), thành công giữ nguyên văn nhãn hiện hữu
 * Notice/WardBed, ModuleButton thêm "Tổng N nút chức năng"
 * (rỗng thật Tổng 0 cạnh dòng rỗng nguyên văn), idle chưa chọn
 * menu ghi rõ chưa xác định thay vì im lặng/0 giả. Notice giữ
 * aria-live polite trên span đếm như hiện hữu, WardBed giữ
 * aria-live của nhãn thành công chuyển lên dòng bền vững,
 * ModuleButton dòng đếm không aria-live (loading role=status +
 * lỗi role=alert hiện hữu đã announce, tránh đọc trùng).
 * Không đổi payload/nghiệp vụ/testid branch; X-36 giữ PARTIAL,
 * không tự promote (live-check residual web-checker sau merge
 * + rebuild, write-free).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-2730 review133 X-36 nhãn đếm Notice/WardBed/ModuleButton 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const unit of ['thông báo', 'bệnh nhân nội trú', 'nút chức năng']) {
      const loading = pagedCountStateLabel({
        loading: true, error: '', total: null, unit,
        page: 1, totalPages: null, showPage: false,
      });
      const failed = pagedCountStateLabel({
        loading: false, error: 'Lỗi 502', total: null, unit,
        page: 1, totalPages: null, showPage: false,
      });
      const empty = pagedCountStateLabel({
        loading: false, error: '', total: 0, unit,
        page: 1, totalPages: 1, showPage: false,
      });
      expect(loading).toBe(`Đang tải — chưa xác định tổng số ${unit}`);
      expect(failed).toBe(`Không tải được dữ liệu — chưa xác định tổng số ${unit}`);
      expect(empty).toBe(`Tổng 0 ${unit}`);
      expect(new Set([loading, failed, empty]).size).toBe(3);
      expect(
        pagedCountStateLabel({
          loading: false, error: 'x', total: 12, unit,
          page: 1, totalPages: null, showPage: false,
        }),
      ).not.toContain('Tổng 12');
      expect(
        pagedCountStateLabel({
          loading: true, error: 'x', total: 12, unit,
          page: 1, totalPages: null, showPage: false,
        }),
      ).not.toContain('Tổng 12');
    }
  });

  it('NoticeCenter: nhãn đếm bền vững aria-live trước branch loading/lỗi/bảng', () => {
    const src = read('src/components/NoticeCenter.tsx');
    expect(src).toContain('pagedCountStateLabel');
    expect(src).toContain("unit: 'thông báo'");
    expect(src).toContain('showPage: false');
    expect(src).toContain('loading,');
    expect(src).toContain("error: error ?? ''");
    // Thành công giữ nguyên văn nhãn hiện hữu.
    expect(src).toContain('· ${groups.length} nhóm · hộp tin ${res.inboxCount}');
    expect(occurrences(src, 'data-testid="thong-bao-count"')).toBe(1);
    const countLine =
      src.split('\n').find((l) => l.includes('thong-bao-count')) ?? '';
    expect(countLine).toContain('aria-live="polite"');
    const countAt = src.indexOf('data-testid="thong-bao-count"');
    expect(countAt).toBeLessThan(src.indexOf('data-testid="thong-bao-loading"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="thong-bao-error"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="thong-bao-groups"'));
  });

  it('WardBedClient: bỏ early-return, nhãn đếm bền vững trước branch loading/lỗi/nội dung', () => {
    const src = read('src/components/WardBedClient.tsx');
    // dot-2933 supersede: bo pagedCountStateLabel/loadError gop
    // nguon Sett+BaseAPI, chua xac dinh ghi rieng tung ve;
    // dot-2913 unit bo "có giường" (quá scope).
    expect(src).not.toContain('const loadError');
    expect(src).toContain("'Chưa xác định tổng số khu bệnh'");
    expect(src).toContain("'Chưa xác định tổng số bệnh nhân nội trú'");
    expect(src).not.toContain('bệnh nhân nội trú có giường');
    // Thành công giữ nguyên văn nhãn hiện hữu, đúng một chỗ.
    expect(occurrences(src, 'bệnh nhân nội trú')).toBeGreaterThanOrEqual(1);
    // dot-2933 tach 2 ve theo nguon (render thanh cong van
    // "N khu benh · M benh nhan noi tru").
    expect(src).toContain('`${areaCounts.length} khu bệnh`');
    expect(src).toContain('`${patients.length} bệnh nhân nội trú`');
    // dot-2917 thu hẹp: focus effect `if (loading) {` không phải
    // early-return render; intent gốc là không return sớm toàn
    // màn theo loading/lỗi (nhãn đếm bền vững phía trên branch).
    expect(src).not.toContain('if (loading) return');
    expect(src).not.toContain('if (loadError) return');
    expect(occurrences(src, 'data-testid="ward-bed-count"')).toBe(1);
    const countLine =
      src.split('\n').find((l) => l.includes('ward-bed-count')) ?? '';
    expect(countLine).toContain('aria-live="polite"');
    const countAt = src.indexOf('data-testid="ward-bed-count"');
    expect(countAt).toBeLessThan(src.indexOf('data-testid="ward-bed-loading"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="ward-bed-error"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="area-select"'));
  });

  it('ModuleButtonClient: nhãn đếm bền vững idle/loading/lỗi/loaded trước branch lưới', () => {
    const src = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(src).toContain('pagedCountStateLabel');
    expect(src).toContain("unit: 'nút chức năng'");
    expect(src).toContain('showPage: false');
    expect(src).toContain("loading: buttons.kind === 'loading'");
    expect(src).toContain("error: buttons.kind === 'error' ? buttons.message : ''");
    expect(src).toContain("total: buttons.kind === 'loaded' ? buttons.rows.length : null");
    expect(src).toContain('Chưa chọn menu — chưa xác định tổng số nút chức năng');
    // Dòng rỗng thật nguyên văn giữ cạnh nhãn Tổng 0.
    expect(src).toContain('Menu này chưa có nút chức năng nào.');
    expect(occurrences(src, 'data-testid="module-button-count"')).toBe(1);
    const countAt = src.indexOf('data-testid="module-button-count"');
    expect(countAt).toBeLessThan(src.indexOf("buttons.kind === 'loading' &&"));
    expect(countAt).toBeLessThan(src.indexOf("buttons.kind === 'error' &&"));
    expect(countAt).toBeLessThan(src.indexOf("buttons.kind === 'loaded' &&"));
  });

  it('docs data-counts-matrix ghi cập nhật dot-2730, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2730 (review133, X-36 nhãn đếm Notice/WardBed/ModuleButton)',
    );
    expect(docs).toContain('dot2730-basehosp-review133-x36-labels.test.ts');
  });
});
