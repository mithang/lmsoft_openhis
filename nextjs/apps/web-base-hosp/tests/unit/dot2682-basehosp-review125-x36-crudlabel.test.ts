import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clampedGridPage, crudCountLabel } from '@/components/BaseCrudClient';

/**
 * dot-2682 (review125 X-36, slice4): nhãn đếm/trang BaseCrudClient
 * 3 trạng thái loading/lỗi/rỗng-thật.
 *
 * Đối chiếu gốc jqGrid (HOSP.Web wwwroot/js/jqgrid/grid.locale-vi.js):
 * loadtext "Đang tải...", emptyrecords "Không có dữ liệu hiển thị",
 * recordtext "Hiển thị {0} - {1} trong tổng số {2} bản ghi",
 * pgtext "Trang {0} trên tổng số {1} trang" — gốc phân biệt đang
 * tải với rỗng; lỗi tải jqGrid không có nhãn đếm riêng (loadError)
 * nên FE phải tự nói rõ chưa xác định, không mượn nhãn rỗng.
 *
 * Defect còn lại sau dot-2644/2645 tại base ab890e1df: total null
 * khi đang tải và khi lỗi đều hiện cùng một câu "Chưa xác định
 * tổng số bản ghi — trang p/—" trong aria-live, người dùng (kể cả
 * screen reader) không phân biệt được đang chờ hay đã hỏng; kèm
 * clampedGridPage trần Math.min/Math.max: page NaN -> NaN (vòng
 * kẹp-trang trong load so clamped !== currentPage luôn đúng với
 * NaN, nguy cơ lặp tải vô hạn), page lẻ 2.5 giữ nguyên gửi backend.
 *
 * Senior tự approve (nghiên cứu app tương tự: DataTables
 * processing/zeroRecords + GOV.UK/NHS status text): nhãn đếm là
 * live region duy nhất nói trạng thái — Đang tải / Không tải
 * được / Tổng N thật (0 chỉ khi records=0 đã xác nhận); trang
 * hiển thị kẹp về trang cuối thật, không "trang 2/1". Không đổi
 * payload/nghiệp vụ/org-scope; X-36 giữ PARTIAL (live-check từng
 * danh mục là residual web-checker).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2682 review125 X-36 nhãn đếm BaseCrud 3 trạng thái', () => {
  it('loading khác lỗi khác rỗng-thật, không Tổng 0 giả', () => {
    const loading = crudCountLabel({
      loading: true, error: '', total: null, page: 1, totalPages: null,
    });
    const failed = crudCountLabel({
      loading: false, error: 'Lỗi 502', total: null, page: 1, totalPages: null,
    });
    const empty = crudCountLabel({
      loading: false, error: '', total: 0, page: 1, totalPages: 1,
    });
    expect(loading).toBe('Đang tải — chưa xác định tổng số bản ghi — trang 1/—');
    expect(failed).toBe(
      'Không tải được dữ liệu — chưa xác định tổng số bản ghi — trang 1/—',
    );
    expect(empty).toBe('Tổng 0 bản ghi — trang 1/1');
    expect(new Set([loading, failed, empty]).size).toBe(3);
    expect(loading).not.toContain('Tổng 0');
    expect(failed).not.toContain('Tổng 0');
    // Đang tải lại trang 3: giữ trang đang xin, tổng trang chưa biết.
    expect(
      crudCountLabel({ loading: true, error: '', total: null, page: 3, totalPages: null }),
    ).toBe('Đang tải — chưa xác định tổng số bản ghi — trang 3/—');
    // Lỗi thắng total cũ còn sót (không hiện tổng của lọc trước).
    expect(
      crudCountLabel({ loading: false, error: 'x', total: 48, page: 2, totalPages: 3 }),
    ).toContain('Không tải được dữ liệu');
    // Loading thắng error cũ (load() đã xóa error, đây là phòng thủ).
    expect(
      crudCountLabel({ loading: true, error: 'x', total: null, page: 2, totalPages: null }),
    ).toContain('Đang tải');
    // Chưa biết mà không loading/lỗi: giữ câu chưa xác định dot-2644.
    expect(
      crudCountLabel({ loading: false, error: '', total: null, page: 2, totalPages: null }),
    ).toBe('Chưa xác định tổng số bản ghi — trang 2/—');
    // Tổng thật giữ nguyên định dạng dot-2644.
    expect(
      crudCountLabel({ loading: false, error: '', total: 48, page: 2, totalPages: 3 }),
    ).toBe('Tổng 48 bản ghi — trang 2/3');
  });

  it('trang hiển thị kẹp về trang cuối thật, không trang 2/1', () => {
    expect(
      crudCountLabel({ loading: false, error: '', total: 20, page: 2, totalPages: 1 }),
    ).toBe('Tổng 20 bản ghi — trang 1/1');
    // Rỗng thật mà đang ở trang vượt cuối: kẹp 1/1, vẫn Tổng 0 thật.
    expect(
      crudCountLabel({ loading: false, error: '', total: 0, page: 5, totalPages: 0 }),
    ).toBe('Tổng 0 bản ghi — trang 1/1');
    expect(clampedGridPage(2, 1)).toBe(1);
    expect(clampedGridPage(3, 3)).toBe(3);
    expect(clampedGridPage(5, 0)).toBe(1);
  });

  it('clampedGridPage fail-closed page hỏng/lẻ, không NaN lặp vòng', () => {
    expect(clampedGridPage(Number.NaN, 3)).toBe(1);
    expect(clampedGridPage(Number.POSITIVE_INFINITY, 3)).toBe(1);
    expect(clampedGridPage(0, 3)).toBe(1);
    expect(clampedGridPage(-2, 3)).toBe(1);
    expect(clampedGridPage(2.9, 3)).toBe(2);
    expect(clampedGridPage(2, 2.9)).toBe(2);
    // Tổng trang chưa biết (NaN/Infinity): giữ trang đã xin, không
    // bịa kẹp về 1 gây tải lại sai trang.
    expect(clampedGridPage(3, Number.NaN)).toBe(3);
    expect(clampedGridPage(3, Number.POSITIVE_INFINITY)).toBe(3);
    // Nhãn với page hỏng không hiện NaN/Infinity cho người dùng.
    expect(
      crudCountLabel({
        loading: true, error: '', total: null, page: Number.NaN, totalPages: null,
      }),
    ).toBe('Đang tải — chưa xác định tổng số bản ghi — trang 1/—');
  });

  it('JSX nhãn đếm giữ aria-live polite + nối trạng thái loading/error', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    // Khóa cũ dot-2542/2602/2644: đúng span live + lời gọi nhãn.
    expect(src).toContain(
      '<span aria-live="polite">\n          {pagedCountLabel(total, \'bản ghi\', page, total === null ? null : totalPages)}',
    );
    // Wrapper trong component cấp loading/error thật vào nhãn.
    expect(src).toContain('crudCountLabel({');
    expect(src).toContain('loading,');
    expect(src).toContain('error,');
    // Lỗi tải vẫn xóa total (không Tổng 0 giả), org-scope không đổi.
    expect(src).toContain('setTotal(null); // dot-2644: lỗi tải không phải Tổng 0');
    expect(src).not.toContain('params.OrganizeId');
  });
});
