import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clampedPagedPage } from '@/lib/pagination';

/**
 * dot-2654 (review119 X-36 nhãn đếm/trang còn lại, slice1): nối
 * dot-2644 (count null), dot-2645 (full-list/tree 1/1 + kẹp BaseCrud),
 * dot-2648 (Gzyb/Role/Combination/OrganizeLookup), dot-2651
 * (MedicineBhyt/Relations/Diagnose/SysDictionary/Users).
 *
 * Audit còn lại tại base fe914b8a5: họ paged server-side duy nhất
 * chưa kẹp trang vượt cuối là 4 lưới tra cứu ChargeItem/Material/
 * Supplier/MedicineSearch. pageState của chúng (dot-2217/2219)
 * fail-closed payload lệch invariant nhưng vẫn chấp nhận hợp lệ
 * trang vượt cuối (rows=[] + total>0 + page>totalPages, vd dữ liệu
 * thu hẹp giữa hai lần chuyển trang): nhãn Tổng/trang bị ẩn cùng
 * bảng (chỉ hiện khi rows>0) và thông điệp rỗng "Không tìm thấy
 * ... khớp điều kiện lọc" hiện như lọc rỗng thật, pager cũng bị
 * ẩn nên người dùng kẹt không về được trang trước — rỗng giả,
 * cùng defect dot-2645/2648/2651 đã sửa cho mọi họ paged khác.
 * Nay load() kẹp về trang cuối thật bằng clampedPagedPage và tải
 * lại trang đó trong cùng vòng lặp (trang giảm nghiêm ngặt nên
 * kết thúc; mẫu Role/Gzyb dot-2648); rỗng thật total=0 giữ
 * totalPages=1, trang 1 không kẹp, thông điệp rỗng giữ nguyên.
 *
 * Họ đã đúng, khóa giữ: nhãn Tổng/trang của 4 lưới chỉ hiện khi
 * !loading && !error && rows>0 nên không stale lúc tải/lỗi;
 * MedicineSearch lọc client theo mã dạng bào chế đã safePage;
 * CatalogClient safePage + pager chỉ khi >1 trang, StaffClient/
 * WardBed/Report/Consult/Antibiotic/ProjectMx/NoticeCenter nhãn
 * đếm sau guard loading/error hoặc xóa dữ liệu cũ khi đổi lọc.
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/jqGrid
 * server-side — trang vượt cuối sau khi dữ liệu thu hẹp phải kẹp
 * về trang cuối thật và tải lại, không trình rỗng giả; nhãn đếm
 * chỉ trình khi khớp kết quả đang hiện. Không đổi payload/
 * nghiệp vụ/org-scope, không chạm landmark/pagination nav (slice2)
 * hay validator FK (slice3); X-36 giữ PARTIAL (đối chiếu live 66
 * grid với count DB + vendor DDL là residual web-checker/parent,
 * nhóm 3/4 chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const SEARCHES = [
  'src/components/ChargeItemSearch.tsx',
  'src/components/MaterialSearch.tsx',
  'src/components/SupplierSearch.tsx',
  'src/components/MedicineSearch.tsx',
] as const;

describe('dot-2654 review119 X-36 nhãn đếm/trang còn lại', () => {
  it('4 lưới tra cứu kẹp trang vượt cuối + tải lại trang cuối thật', () => {
    expect(clampedPagedPage(2, 1)).toBe(1);
    expect(clampedPagedPage(1, 1)).toBe(1);
    for (const rel of SEARCHES) {
      const src = read(rel);
      // dot-2694: import thêm pagedCountStateLabel (nhãn 3 trạng thái).
      expect(src).toContain(
        "import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination';",
      );
      // Kẹp theo totalPages server đã validate, tải lại trong vòng
      // lặp với trang giảm nghiêm ngặt (không đệ quy, không kẹt).
      expect(src).toContain('const clamped = clampedPagedPage(wanted, pageState.totalPages);');
      expect(src).toContain('wanted = clamped;');
      expect(src).toContain('continue;');
      // Trang xin gửi đi là trang đã kẹp, pageState đối chiếu wanted.
      expect(src).toContain('page=${wanted}');
    }
  });

  it('nhãn Tổng/trang 4 lưới không stale lúc tải/lỗi (họ đã đúng)', () => {
    for (const rel of SEARCHES) {
      const src = read(rel);
      // Bảng + nhãn đếm/trang chỉ hiện khi đã tải xong, không lỗi,
      // có dòng — nhãn lọc/trang cũ không trình lúc tải lọc mới.
      expect(src).toContain('{!loading && !error && rows && rows.length > 0 && (');
      // Lỗi tải xóa rows nên nhãn cũ không còn cạnh thông báo lỗi.
      expect(src).toContain('setRows(null);');
    }
    // Lọc client mã dạng bào chế của MedicineSearch đã kẹp safePage.
    const med = read('src/components/MedicineSearch.tsx');
    expect(med).toContain('const safePage = Math.min(Math.max(1, p), pages);');
  });

  it('họ đã đúng giữ nguyên (Catalog/Staff/WardBed/ProjectMx/Notice)', () => {
    const catalog = read('src/components/CatalogClient.tsx');
    expect(catalog).toContain('const safePage = Math.min(page, totalPages);');
    expect(catalog).toContain('{totalPages > 1 ? (');
    // Staff/WardBed: màn loading/error đứng trước nhãn tổng.
    expect(read('src/app/to-chuc/nhan-vien/StaffClient.tsx')).toContain('if (rows === null)');
    expect(read('src/components/WardBedClient.tsx')).toContain('if (loading)');
    // ProjectMx xóa chi tiết cũ khi đổi gói; NoticeCenter lỗi xóa res.
    expect(read('src/app/to-chuc/du-an/ProjectMxClient.tsx')).toContain('setData(null);');
    expect(read('src/components/NoticeCenter.tsx')).toContain('setRes(null);');
  });
});
