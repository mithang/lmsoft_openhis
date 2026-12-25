import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2694 (review127 X-36, slice4): nhãn đếm 3 trạng thái cho họ
 * lưới tra cứu phân trang còn chưa áp pagedCountStateLabel sau
 * dot-2687 (Gzyb/Role/Combination/OrganizeLookup) + dot-2682
 * (BaseCrudClient).
 *
 * Planning/Review (senior tự approve): audit mọi lưới có nhãn
 * Tổng/trang phân trang trong web-base-hosp:
 * - Đã áp helper: BaseCrudClient, GzybCatalogueClient, RoleClient,
 *   CombinationClient, OrganizeLookup.
 * - Nhãn chỉ ở branch đã tải thành công, loading/lỗi early-return
 *   toàn màn (không kẹt/rỗng giả): UsersClient, StaffClient,
 *   CatalogClient, trang chủ — không sửa, tránh churn.
 * - Còn thiếu họ tra cứu: ChargeItemSearch, MaterialSearch,
 *   MedicineSearch, SupplierSearch (nhãn đếm nằm trong section
 *   rows>0 nên aria-live unmount khi đang tải/lỗi/rỗng thật —
 *   đúng defect OrganizeLookup dot-2687 đã sửa; rỗng thật không có
 *   "Tổng 0 — trang 1/1", total khởi tạo 0/total cũ còn sót không
 *   được nói thành tổng của điều kiện lọc mới), DiagnoseLookup
 *   (nhãn luôn hiện nhưng loading chỉ "Đang tải dữ liệu…" và lỗi
 *   chỉ "Chưa tải được dữ liệu" — không phân biệt chưa tải với đã
 *   hỏng, không trang/chưa-xác-định), SysDictionary (nhãn bị
 *   branch loading/lỗi che nên aria-live unmount, total fallback 0).
 *
 * Quyết định UI/UX: một dòng đếm aria-live bền vững phía trên bảng
 * (mẫu Diagnose/SysDictionary/Users hiện hữu), pager giữ ở chân
 * bảng; helper dùng chung pagedCountStateLabel cho 3 trạng thái
 * Đang tải / Không tải được / Tổng thật (Tổng 0 chỉ khi rỗng đã
 * xác nhận). Giữ nguyên data-testid, đơn vị, tiền tố mã dạng bào
 * chế (Medicine) và hậu tố từ khóa khớp (Diagnose/SysDictionary)
 * chỉ ở branch thành công. Không đổi payload/nghiệp vụ; X-36 giữ
 * PARTIAL (live-check là residual web-checker).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const SEARCH_GRIDS = [
  {
    file: 'src/components/ChargeItemSearch.tsx',
    countId: 'charge-item-search-count',
    loadingId: 'charge-item-search-loading',
    unit: 'hạng mục',
    manual: 'Tổng {total} hạng mục',
  },
  {
    file: 'src/components/MaterialSearch.tsx',
    countId: 'material-search-count',
    loadingId: 'material-search-loading',
    unit: 'vật tư',
    manual: 'Tổng {total} vật tư',
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    countId: 'medicine-search-count',
    loadingId: 'medicine-search-loading',
    unit: 'thuốc',
    manual: 'Tổng ${total} thuốc',
  },
  {
    file: 'src/components/SupplierSearch.tsx',
    countId: 'supplier-search-count',
    loadingId: 'supplier-search-loading',
    unit: 'nhà cung cấp',
    manual: 'Tổng {total} nhà cung cấp',
  },
] as const;

describe('dot-2694 review127 X-36 nhãn đếm lưới tra cứu 3 trạng thái', () => {
  it('3 trạng thái phân biệt, rỗng thật mới Tổng 0 (đơn vị họ tra cứu)', () => {
    for (const { unit } of SEARCH_GRIDS) {
      const loading = pagedCountStateLabel({
        loading: true, error: '', total: null, unit, page: 1, totalPages: null,
      });
      const failed = pagedCountStateLabel({
        loading: false, error: 'Lỗi 502', total: null, unit, page: 1, totalPages: null,
      });
      const empty = pagedCountStateLabel({
        loading: false, error: '', total: 0, unit, page: 1, totalPages: 1,
      });
      expect(loading).toBe(`Đang tải — chưa xác định tổng số ${unit} — trang 1/—`);
      expect(failed).toBe(`Không tải được dữ liệu — chưa xác định tổng số ${unit} — trang 1/—`);
      expect(empty).toBe(`Tổng 0 ${unit} — trang 1/1`);
      expect(new Set([loading, failed, empty]).size).toBe(3);
      // Total cũ còn sót không thắng lỗi/loading của lọc mới.
      expect(
        pagedCountStateLabel({
          loading: false, error: 'x', total: 48, unit, page: 2, totalPages: 3,
        }),
      ).not.toContain('Tổng 48');
    }
    // Diagnose giữ hậu tố từ khóa trong unit ở branch thành công.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 3, unit: 'dòng — khớp từ khóa “A00”',
        page: 1, totalPages: 1,
      }),
    ).toBe('Tổng 3 dòng — khớp từ khóa “A00” — trang 1/1');
    // SysDictionary giữ separator ' · '.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 0, unit: 'loại', page: 1, totalPages: 1,
        separator: ' · ',
      }),
    ).toBe('Tổng 0 loại · trang 1/1');
  });

  it('4 lưới search: helper + nhãn bền vững trước status, bỏ nhãn tay trong section rows>0', () => {
    for (const g of SEARCH_GRIDS) {
      const src = read(g.file);
      expect(src, g.file).toContain('pagedCountStateLabel');
      expect(src, g.file).not.toContain(g.manual);
      // Nhãn đếm (aria-live) render trước status loading của board,
      // không còn nằm trong section chỉ hiện khi rows>0.
      const countAt = src.indexOf(`data-testid="${g.countId}"`);
      const loadingAt = src.indexOf(`data-testid="${g.loadingId}"`);
      expect(countAt, g.file).toBeGreaterThan(-1);
      expect(loadingAt, g.file).toBeGreaterThan(-1);
      expect(countAt, g.file).toBeLessThan(loadingAt);
      // Chưa searched lần đầu = đang tải, không "chưa xác định" kẹt
      // và không Tổng 0 khởi tạo.
      expect(src, g.file).toContain('loading: loading || !searched');
      expect(src, g.file).toContain("error: error ?? ''");
    }
  });

  it('DiagnoseLookup: helper thay nhãn tay loading/lỗi mơ hồ, giữ testid + từ khóa', () => {
    const src = read('src/components/DiagnoseLookup.tsx');
    expect(src).toContain('pagedCountStateLabel');
    expect(src).toContain('data-testid="chan-doan-total"');
    expect(src).not.toContain("'Chưa tải được dữ liệu'");
    expect(src).not.toContain('Tổng ${result.total} dòng');
    expect(src).toContain('khớp từ khóa');
    expect(src).toContain("error: error ?? ''");
    expect(src).toContain('total: result?.total ?? null');
  });

  it('SysDictionary: nhãn luôn hiện trước branch loading/lỗi, total null khi chưa biết', () => {
    const src = read('src/components/SysDictionary.tsx');
    expect(src).toContain('pagedCountStateLabel');
    expect(src).not.toContain('Tổng ${total} loại');
    expect(src).not.toContain('Tổng ${total} mục');
    const countAt = src.indexOf('data-testid="tu-dien-total"');
    const loadingAt = src.indexOf('data-testid="tu-dien-loading"');
    expect(countAt).toBeGreaterThan(-1);
    expect(loadingAt).toBeGreaterThan(-1);
    expect(countAt).toBeLessThan(loadingAt);
    expect(src).toContain('total: res?.total ?? null');
    expect(src).toContain("separator: ' · '");
  });
});
