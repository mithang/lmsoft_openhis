import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clampedPagedPage, pagedCountLabel } from '@/lib/pagination';

/**
 * dot-2648 (review117 X-36 nhãn đếm/trang còn lại, slice1): audit
 * họ client riêng sau dot-2644 (count null 4 lưới chính) và
 * dot-2645 (full-list/tree BaseCrud nhãn 1/1 + kẹp trang vượt cuối).
 *
 * Defect thật còn lại tại base d6356525c:
 * - GzybCatalogueClient (nhãn chưa exercised live r116): onSearch/
 *   onPage không xóa records cũ khi bắt đầu tải như Role/Combination
 *   (dot-2644) nên nhãn giữ tổng của lọc/trang trước trong lúc tải
 *   và chỉ đổi khi xong/lỗi — count cũ trình như count hiện tại.
 * - Role/Gzyb/Combination/OrganizeLookup (12 paged client riêng):
 *   tải lại trang hiện tại sau xóa/thu hẹp (Role xóa dòng cuối trang
 *   cuối rồi load(page)) hiện nhãn không thể có "trang 2/1" + lưới
 *   rỗng giả, đúng defect dot-2645 đã sửa cho BaseCrud nhưng residual
 *   ghi "kẹp trang client riêng vòng sau".
 * - OrganizeLookup giữ grid cũ khi tìm/chuyển trang/tải lại nên nhãn
 *   "Trang p/tổng — N bản ghi" của lọc cũ hiện suốt lúc tải lọc mới.
 *
 * Họ đã đúng, khóa giữ nguyên: full-list CatalogClient safePage +
 * pager chỉ hiện khi >1 trang, Orgs/SystemApps/DutyDoctors count
 * filtered/rows sau guard loading/error (null không thành Tổng 0),
 * Users/Staff rows=null -> màn loading/error trước nhãn tổng,
 * SysDictionary loading/error branch trước nhãn, search họ
 * Medicine/Charge/Material/Supplier nhãn chỉ khi rows>0 đã tải.
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/jqGrid
 * server-side — count chưa biết hiện chưa xác định (dot-2644),
 * trang vượt cuối kẹp về trang cuối thật và tải lại trang đó
 * (mẫu CatalogClient safePage + BaseCrud clampedGridPage), không
 * hiện trang rỗng giả. Helper dùng chung clampedPagedPage trong
 * src/lib/pagination.ts. Không đổi payload/nghiệp vụ/org-scope;
 * X-36 giữ PARTIAL (đối chiếu live 66 grid với count DB + nhãn
 * Gzyb/full-list live là residual web-checker sau merge).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2648 review117 X-36 nhãn đếm/trang client riêng', () => {
  it('clampedPagedPage kẹp trang vượt cuối, rỗng thật về 1/1', () => {
    expect(clampedPagedPage(2, 1)).toBe(1); // xóa dòng cuối trang 2
    expect(clampedPagedPage(5, 3)).toBe(3);
    expect(clampedPagedPage(3, 3)).toBe(3);
    expect(clampedPagedPage(1, 31)).toBe(1); // Combination r116 Tổng 304
    expect(clampedPagedPage(2, 0)).toBe(1); // records=0, total trang server 0
    expect(clampedPagedPage(0, 3)).toBe(1);
    expect(clampedPagedPage(Number.NaN, 3)).toBe(1);
    // Nhãn sau kẹp không còn trang 2/1; count null vẫn chưa xác định.
    expect(pagedCountLabel(8, 'vai trò', clampedPagedPage(2, 1), 1, ', ')).toBe(
      'Tổng 8 vai trò, trang 1/1',
    );
    expect(pagedCountLabel(null, 'bản ghi', 1, null)).toContain('Chưa xác định');
  });

  it('Gzyb xóa tổng cũ khi tìm/chuyển trang + kẹp trang vượt cuối', () => {
    const src = read('src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx');
    // onSearch + onPage đều setRecords(null) trước loadGrid (dot-2644).
    const search = src.slice(src.indexOf('async function onSearch'), src.indexOf('async function onPage'));
    const page = src.slice(src.indexOf('async function onPage'), src.indexOf('async function onMaxLsh'));
    expect(search).toContain('setRecords(null)');
    expect(page).toContain('setRecords(null)');
    // loadGrid kẹp theo records/PAGE_SIZE và tải lại trang cuối thật.
    expect(src).toContain('clampedPagedPage');
    expect(src).toContain('Math.ceil(parsed.records / PAGE_SIZE)');
  });

  it('Role/Combination kẹp trang vượt cuối khi tải lại', () => {
    const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    expect(role).toContain('clampedPagedPage(wanted, parsed.totalPages)');
    const comb = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(comb).toContain('clampedPagedPage(wanted, Math.ceil(norm.total / tab.pageSize))');
  });

  it('OrganizeLookup không giữ nhãn grid cũ khi tải + kẹp trang', () => {
    const src = read('src/app/to-chuc/OrganizeLookup.tsx');
    const effect = src.slice(src.indexOf('setGridLoading(true)'), src.indexOf('setTreeLoading(true)'));
    expect(effect).toContain('setGrid(null)');
    expect(src).toContain('clampedPagedPage(page, parsed.total)');
  });

  it('full-list/count-null họ đã đúng giữ nguyên (không Tổng 0 giả)', () => {
    const catalog = read('src/components/CatalogClient.tsx');
    expect(catalog).toContain('const safePage = Math.min(page, totalPages)');
    expect(catalog).toContain('{totalPages > 1 ? (');
    for (const rel of [
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/DutyDoctors.tsx',
    ]) {
      const src = read(rel);
      // Guard loading/error bằng state null trước nhãn Tổng số.
      expect(src).toMatch(/useState<[^>]*\| null>\(null\)/);
      expect(src).toContain('Tổng số:');
    }
    const users = read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('useState<UserRow[] | null>(null)');
    const dict = read('src/components/SysDictionary.tsx');
    // dot-2694: nhãn đếm bền vững trước branch loading/lỗi (3 trạng
    // thái pagedCountStateLabel), thay khóa cũ nhãn bị branch che.
    expect(dict.indexOf('tu-dien-total')).toBeLessThan(dict.indexOf('tu-dien-loading'));
    expect(dict.indexOf('tu-dien-total')).toBeLessThan(dict.indexOf('tu-dien-error'));
  });
});
