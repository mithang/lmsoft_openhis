import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';
import { organizeGridCountLabel } from '@/app/to-chuc/OrganizeLookup';

/**
 * dot-2687 (review126 X-36, slice3): nhãn đếm/total null-chưa-xác-định
 * ở client riêng còn sót sau dot-2682 (BaseCrudClient).
 *
 * Planning/Review (senior tự approve): audit mọi client có nhãn
 * Tổng/trang/đếm aria-live ngoài BaseCrud (dialog/notice/session
 * ngoài scope slice này):
 * - Đã trung thực, không sửa: Users/Staff/Orgs/SystemApps/Catalog/
 *   DutyDoctors/WardBed (early-return loading/lỗi, nhãn chỉ khi có
 *   dữ liệu), Charge/Material/Medicine/SupplierSearch (nhãn chỉ khi
 *   rows>0, loading/lỗi/rỗng có status riêng), DiagnoseLookup
 *   (Đang tải / Chưa tải được / Tổng thật, lỗi xóa result),
 *   SysDictionary (nhãn bị branch loading/lỗi che, lỗi xóa res),
 *   MedicineBhyt/ProductUnit/WardHead/Agri/ItemsDataByType/
 *   UserRelations/StaffRelations (đếm chỉ ở branch đã tải, records
 *   null được guard), trang chủ (nhãn chỉ ở branch tải thành công).
 * - Còn sót 1: Gzyb/Role/Combination dùng pagedCountLabel trần —
 *   total null khi đang tải và khi lỗi cùng một câu "Chưa xác định
 *   tổng số … — trang p/—" trong aria-live, đúng defect dot-2682 đã
 *   sửa cho BaseCrud nhưng 3 client riêng chưa được cấp
 *   loading/error. Mẫu gốc jqGrid grid.locale-vi.js: loadtext
 *   "Đang tải...", emptyrecords "Không có dữ liệu hiển thị",
 *   recordtext/pgtext chỉ khi có records/total thật; DataTables
 *   processing/zeroRecords + GOV.UK/NHS status text cùng nguyên tắc.
 * - Còn sót 2: OrganizeLookup rỗng thật (records=0, total trang=0
 *   theo EmptyPaged gốc) hiện "Trang 1/0 — 0 bản ghi" không thể có,
 *   và khi đang tải/lỗi nav+nhãn aria-live biến mất hẳn (grid null)
 *   nên live region không nói được trạng thái đếm.
 *
 * Quyết định: helper dùng chung pagedCountStateLabel trong
 * lib/pagination (3 trạng thái Đang tải / Không tải được / Tổng
 * thật, Tổng 0 chỉ khi records=0 đã xác nhận, trang hiển thị kẹp
 * về trang cuối thật, page hỏng fail-closed về 1); 3 client giữ
 * nguyên lời gọi JSX/khóa aria-live cũ qua wrapper cấp
 * loading/error thật (mẫu dot-2682). Role: error dùng chung cho
 * lỗi ghi (lưu/xóa/validate) nên wrapper chỉ cấp error khi
 * total===null — lỗi ghi không xóa tổng lưới đã tải thật.
 * OrganizeLookup: nhãn luôn hiện trong nav (nút khóa khi chưa có
 * grid), rỗng thật "Trang 1/1 — 0 bản ghi". Không đổi
 * payload/nghiệp vụ/org-scope; X-36 giữ PARTIAL (live-check từng
 * danh mục là residual web-checker).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2687 review126 X-36 nhãn đếm client riêng 3 trạng thái', () => {
  it('loading khác lỗi khác rỗng-thật, không Tổng 0 giả', () => {
    const loading = pagedCountStateLabel({
      loading: true, error: '', total: null, unit: 'bản ghi', page: 1, totalPages: null,
    });
    const failed = pagedCountStateLabel({
      loading: false, error: 'Lỗi 502', total: null, unit: 'bản ghi', page: 1, totalPages: null,
    });
    const empty = pagedCountStateLabel({
      loading: false, error: '', total: 0, unit: 'bản ghi', page: 1, totalPages: 1,
    });
    expect(loading).toBe('Đang tải — chưa xác định tổng số bản ghi — trang 1/—');
    expect(failed).toBe('Không tải được dữ liệu — chưa xác định tổng số bản ghi — trang 1/—');
    expect(empty).toBe('Tổng 0 bản ghi — trang 1/1');
    expect(new Set([loading, failed, empty]).size).toBe(3);
    expect(loading).not.toContain('Tổng 0');
    expect(failed).not.toContain('Tổng 0');
    // Đang tải lại trang 3: giữ trang đang xin, tổng trang chưa biết.
    expect(
      pagedCountStateLabel({
        loading: true, error: '', total: null, unit: 'bản ghi', page: 3, totalPages: null,
      }),
    ).toBe('Đang tải — chưa xác định tổng số bản ghi — trang 3/—');
    // Lỗi thắng total cũ còn sót (không hiện tổng của lọc trước).
    expect(
      pagedCountStateLabel({
        loading: false, error: 'x', total: 48, unit: 'bản ghi', page: 2, totalPages: 3,
      }),
    ).toContain('Không tải được dữ liệu');
    // Loading thắng error cũ (load đã xóa/giữ error tùy client).
    expect(
      pagedCountStateLabel({
        loading: true, error: 'x', total: null, unit: 'bản ghi', page: 2, totalPages: null,
      }),
    ).toContain('Đang tải');
    // Chưa biết mà không loading/lỗi: giữ câu chưa xác định dot-2644.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: null, unit: 'bản ghi', page: 2, totalPages: null,
      }),
    ).toBe('Chưa xác định tổng số bản ghi — trang 2/—');
    // Error trắng không phải lỗi tải.
    expect(
      pagedCountStateLabel({
        loading: false, error: '  ', total: 48, unit: 'bản ghi', page: 2, totalPages: 3,
      }),
    ).toBe('Tổng 48 bản ghi — trang 2/3');
  });

  it('giữ định dạng riêng từng client (separator/pageWord) + kẹp trang', () => {
    // Role: separator ', '.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 8, unit: 'vai trò', page: 1, totalPages: 1, separator: ', ',
      }),
    ).toBe('Tổng 8 vai trò, trang 1/1');
    expect(
      pagedCountStateLabel({
        loading: true, error: '', total: null, unit: 'vai trò', page: 1, totalPages: null, separator: ', ',
      }),
    ).toBe('Đang tải — chưa xác định tổng số vai trò — trang 1/—');
    // Combination: separator ' · ', pageWord 'Trang'.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 11, unit: 'bản ghi', page: 1, totalPages: 1,
        separator: ' · ', pageWord: 'Trang',
      }),
    ).toBe('Tổng 11 bản ghi · Trang 1/1');
    expect(
      pagedCountStateLabel({
        loading: false, error: 'x', total: null, unit: 'bản ghi', page: 2, totalPages: null,
        separator: ' · ', pageWord: 'Trang',
      }),
    ).toBe('Không tải được dữ liệu — chưa xác định tổng số bản ghi — Trang 2/—');
    // Trang hiển thị kẹp về trang cuối thật, không trang 2/1.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 20, unit: 'bản ghi', page: 2, totalPages: 1,
      }),
    ).toBe('Tổng 20 bản ghi — trang 1/1');
    // Rỗng thật totalPages=0 (EmptyPaged gốc) -> 1/1, vẫn Tổng 0 thật.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 0, unit: 'bản ghi', page: 5, totalPages: 0,
      }),
    ).toBe('Tổng 0 bản ghi — trang 1/1');
    // Page hỏng/lẻ fail-closed, không hiện NaN/Infinity/2.9.
    expect(
      pagedCountStateLabel({
        loading: true, error: '', total: null, unit: 'bản ghi', page: Number.NaN, totalPages: null,
      }),
    ).toBe('Đang tải — chưa xác định tổng số bản ghi — trang 1/—');
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 48, unit: 'bản ghi', page: 2.9, totalPages: 3,
      }),
    ).toBe('Tổng 48 bản ghi — trang 2/3');
    // Total hỏng (âm/lẻ) là chưa xác định, không Tổng giả.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: -1, unit: 'bản ghi', page: 1, totalPages: 1,
      }),
    ).toBe('Chưa xác định tổng số bản ghi — trang 1/—');
  });

  it('OrganizeLookup: rỗng thật 1/1, loading/lỗi chưa xác định', () => {
    expect(
      organizeGridCountLabel({ loading: true, error: '', page: 1, grid: null }),
    ).toBe('Đang tải — chưa xác định tổng số bản ghi — Trang 1/—');
    expect(
      organizeGridCountLabel({ loading: false, error: 'Lỗi 502', page: 2, grid: null }),
    ).toBe('Không tải được dữ liệu — chưa xác định tổng số bản ghi — Trang 2/—');
    expect(
      organizeGridCountLabel({ loading: false, error: '', page: 1, grid: null }),
    ).toBe('Chưa xác định tổng số bản ghi — Trang 1/—');
    // Rỗng thật: total trang gốc 0 -> hiện 1/1, không Trang 1/0.
    expect(
      organizeGridCountLabel({
        loading: false, error: '', page: 1,
        grid: { rows: [], total: 0, page: 1, records: 0 },
      }),
    ).toBe('Trang 1/1 — 0 bản ghi');
    // Có dữ liệu giữ định dạng cũ; trang vượt cuối kẹp hiển thị.
    expect(
      organizeGridCountLabel({
        loading: false, error: '', page: 2,
        grid: { rows: [], total: 3, page: 2, records: 25 },
      }),
    ).toBe('Trang 2/3 — 25 bản ghi');
    expect(
      organizeGridCountLabel({
        loading: false, error: '', page: 5,
        grid: { rows: [], total: 1, page: 5, records: 4 },
      }),
    ).toBe('Trang 1/1 — 4 bản ghi');
    // Lỗi thắng grid cũ còn sót.
    expect(
      organizeGridCountLabel({
        loading: false, error: 'x', page: 1,
        grid: { rows: [], total: 3, page: 1, records: 25 },
      }),
    ).toContain('Không tải được dữ liệu');
  });

  it('3 client giữ lời gọi JSX/aria-live cũ + wrapper cấp loading/error', () => {
    const gzyb = read('src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx');
    expect(gzyb).toContain(
      "{pagedCountLabel(records, 'bản ghi', page, records === null ? null : totalPages)}",
    );
    expect(gzyb).toContain('pagedCountStateLabel({');
    expect(gzyb).toContain('loading,');
    expect(gzyb).toContain('error,');

    const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    expect(role).toContain(
      "{pagedCountLabel(total, 'vai trò', page, total === null ? null : totalPages, ', ')}",
    );
    expect(role).toContain('pagedCountStateLabel({');
    // Lỗi ghi (lưu/xóa/validate) không xóa tổng lưới đã tải thật:
    // chỉ cấp error cho nhãn khi total chưa biết (lỗi tải).
    expect(role).toContain("error: labelTotal === null ? error : '',");

    const comb = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(comb).toContain(
      "{pagedCountLabel(sysTotal, 'bản ghi', sysPage, sysTotal === null ? null : totalPages, ' · ', 'Trang')}",
    );
    expect(comb).toContain('pagedCountStateLabel({');
    expect(comb).toContain('loading: sysLoading,');
    expect(comb).toContain('error: sysError,');
  });

  it('OrganizeLookup nav/nhãn luôn hiện, nút khóa khi chưa có grid', () => {
    const src = read('src/app/to-chuc/OrganizeLookup.tsx');
    expect(src).toContain('organizeGridCountLabel({');
    expect(src).toContain('loading: gridLoading,');
    expect(src).toContain('error: gridError,');
    expect(src).not.toContain('Trang {grid.page}/{grid.total}');
    expect(src).not.toContain('{grid ? (');
    expect(src).toContain('disabled={gridLoading || !grid || page >= Math.max(1, grid.total)}');
  });
});
