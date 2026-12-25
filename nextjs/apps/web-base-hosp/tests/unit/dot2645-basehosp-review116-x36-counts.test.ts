import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  clampedGridPage,
  gridTotalPages,
  normalizeRows,
} from '@/components/BaseCrudClient';

/**
 * dot-2645 (review116 X-36 data-counts, slice1): audit count/total
 * mọi họ lưới vs gốc .NET/HOSP.API + BFF tại base 2218824a6.
 *
 * Defect thật ở BaseCrudClient (54 chỗ gọi listAction): totalPages
 * luôn suy `ceil(total/20)` trong khi nhiều action 'paged' gốc trả
 * mảng trần nguyên danh sách/cây, không phân trang server —
 * GetTreeGridJson (Module/Department/Organize/ChargeCategory/
 * ItemsType/SysChargeClassification: API ToList nguyên cây, view
 * gốc treeGrid không pager server) và GetList trần (vd
 * Application/Duty/SysMedicineUnit/ProductType: API GetList/ToList
 * bỏ qua page/rows). BFF BasePagedSchema biến mảng trần thành
 * {rows,total:len,page:1,records:len}; client hiện hết len dòng
 * nhưng nhãn bịa trang 1/ceil(len/20) (menu 52 node r100/r101 ->
 * trang 1/3, ProductType 27 dòng r102 -> trang 1/2) và nút Trang
 * sau tải lại đúng nguyên danh sách/cây đó ở "trang 2" giả.
 * Project_TreeViewdata (kind rows, mảng trần) cùng họ.
 *
 * Defect kèm: tải lại trang hiện tại sau xóa/thu hẹp dữ liệu mà
 * trang vượt cuối (rows rỗng, records>0) hiện nhãn không thể có
 * "Tổng N — trang 2/1" + dòng "Chưa có dữ liệu." như danh mục
 * rỗng, dù dữ liệu còn ở trang trước.
 *
 * Nghiên cứu app tương tự + senior tự approve: jqGrid treeGrid/
 * DataTables client-side full-list là 1 trang duy nhất; lưới
 * server-side dùng total trang server trả khi nhất quán với
 * records/pageSize đã xin; trang vượt cuối kẹp về trang cuối
 * thật (mẫu CatalogClient safePage trong cùng portal) thay vì
 * hiện trang rỗng giả. Không đổi payload/nghiệp vụ/org-scope
 * (client không khai OrganizeId; BFF ép tổ chức phiên, thư viện
 * chung libraryScope='common'); X-36 giữ PARTIAL (đối chiếu live
 * từng danh mục với count DB cùng phạm vi là residual web-check).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ Id: i + 1 }));

describe('dot-2645 review116 X-36 totalPages full-list/tree khác paged thật', () => {
  it('mảng trần nguyên cây/danh sách (BFF total=records=len) là 1 trang', () => {
    // Menu tree-grid 52 node (r100/r101), ProductType 27 dòng (r102).
    for (const len of [52, 27, 21]) {
      const data = { rows: rowsOf(len), total: len, page: 1, records: len };
      const norm = normalizeRows(data);
      expect(norm.total).toBe(len);
      expect(gridTotalPages(data, norm.rows.length, norm.total, 20)).toBe(1);
    }
    // Project_TreeViewdata kind rows: mảng trần trực tiếp.
    const bare = rowsOf(25);
    const normBare = normalizeRows(bare);
    expect(gridTotalPages(bare, normBare.rows.length, normBare.total, 20)).toBe(1);
    expect(gridTotalPages([], 0, 0, 20)).toBe(1);
    // records chuỗi (shape cũ normalizeRows giữ): rows>pageSize và
    // rows=total vẫn chứng minh nguyên danh sách, không slice 20.
    const legacy = { rows: rowsOf(25), records: '25' };
    const normLegacy = normalizeRows(legacy);
    expect(gridTotalPages(legacy, normLegacy.rows.length, normLegacy.total, 20)).toBe(1);
  });

  it('paged thật giữ total trang server nhất quán, không kẹp về 1', () => {
    // ProductUnit r102: rows trang 20, records 48, total trang 3.
    const p1 = { rows: rowsOf(20), total: 3, page: 1, records: 48 };
    expect(gridTotalPages(p1, 20, normalizeRows(p1).total, 20)).toBe(3);
    const p3 = { rows: rowsOf(8), total: 3, page: 3, records: 48 };
    expect(gridTotalPages(p3, 8, normalizeRows(p3).total, 20)).toBe(3);
    // Đúng 20/21 bản ghi: ranh giới slice thật.
    const exact = { rows: rowsOf(20), total: 1, page: 1, records: 20 };
    expect(gridTotalPages(exact, 20, 20, 20)).toBe(1);
    const over = { rows: rowsOf(20), total: 2, page: 1, records: 21 };
    expect(gridTotalPages(over, 20, 21, 20)).toBe(2);
    // Rỗng thật + trang vượt cuối của paged thật.
    expect(gridTotalPages({ rows: [], total: 0, page: 1, records: 0 }, 0, 0, 20)).toBe(1);
    expect(gridTotalPages({ rows: [], total: 1, page: 2, records: 20 }, 0, 20, 20)).toBe(1);
    // total trang server hỏng/lệch records: không tin số bịa,
    // suy lại từ records/pageSize đã xin (BFF đã fail-closed
    // trước, đây là lớp phòng thủ client).
    const bad = { rows: rowsOf(20), total: 99, page: 1, records: 48 };
    expect(gridTotalPages(bad, 20, 48, 20)).toBe(3);
    // Shape cũ thiếu total trang: fallback ceil như trước.
    const legacy = { rows: rowsOf(2), records: '42' };
    expect(gridTotalPages(legacy, 2, normalizeRows(legacy).total, 20)).toBe(3);
  });

  it('clampedGridPage kẹp trang vượt cuối về trang cuối thật', () => {
    expect(clampedGridPage(2, 1)).toBe(1);
    expect(clampedGridPage(3, 3)).toBe(3);
    expect(clampedGridPage(1, 3)).toBe(1);
    expect(clampedGridPage(5, 0)).toBe(1);
  });

  it('BaseCrudClient dùng totalPages server/full-list + kẹp trang khi tải', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('const [serverTotalPages, setServerTotalPages] = useState<number | null>(null);');
    expect(src).toContain('gridTotalPages(data, norm.rows.length, norm.total, pageSize)');
    expect(src).toContain('clampedGridPage(currentPage, pages)');
    expect(src).toContain('setServerTotalPages(pages)');
    expect(src).toContain(
      'const totalPages = serverTotalPages ?? Math.max(1, Math.ceil((total ?? 0) / pageSize));',
    );
    // Dòng rỗng phân biệt trang vượt cuối còn dữ liệu với rỗng thật.
    expect(src).toContain('Trang này không còn dữ liệu');
    // Org-scope: client không tự khai OrganizeId trong params lưới.
    expect(src).not.toContain('params.OrganizeId');
  });

  it('ma trận data-counts ghi audit dot-2645 + X-36 giữ PARTIAL', () => {
    const matrix = read('docs/data-counts-matrix.md');
    expect(matrix).toContain('dot-2645');
    expect(matrix).toContain('trang 1/1');
    expect(matrix).toContain('X-36 giữ PARTIAL');
    expect(matrix).not.toContain('X-36 PASS');
  });
});
