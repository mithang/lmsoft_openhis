import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clampedPagedPage } from '@/lib/pagination';

/**
 * dot-2651 (review118 X-36 nhãn đếm/trang còn lại, slice1): nối
 * dot-2644 (count null), dot-2645 (full-list/tree 1/1 + kẹp BaseCrud),
 * dot-2648 (Gzyb/Role/Combination/OrganizeLookup xóa nhãn cũ + kẹp).
 *
 * Audit còn lại tại base c42a4d28b, defect thật:
 * - MedicineBhytClient 3 panel tra cứu BHYT (thuốc BHYT / nông thôn
 *   mới / tên hạng mục): tra từ khóa mới không xóa kết quả cũ nên
 *   nhãn "{n} dòng" + bảng của từ khóa trước hiện suốt lúc tra và
 *   còn nguyên cạnh thông báo lỗi khi tra mới thất bại — count cũ
 *   trình như kết quả hiện tại (cùng họ Gzyb/OrganizeLookup dot-2648).
 *   Panel nông thôn mới còn cắt bảng ở RENDER_CAP=100 dòng mà nhãn
 *   không ghi chú hiển thị như panel thuốc BHYT.
 * - UserRelations/StaffRelations: tìm từ khóa/cơ sở mới giữ nhãn
 *   "Danh sách hiện X/records" của lọc cũ suốt lúc tải (lỗi thì ẩn
 *   vì list null). Giữ list cũ để không mất lựa chọn/panel quan hệ,
 *   nhưng ẩn nhãn đếm + hiện trạng thái đang tải.
 * - DiagnoseLookup/SysDictionary/UsersClient: dữ liệu thu hẹp khi
 *   đang ở trang cuối (tải lại/trang sâu) hiện nhãn không thể có
 *   "trang 2/1" + thông điệp rỗng giả, đúng defect dot-2645/2648 đã
 *   sửa cho BaseCrud/client riêng nhưng 3 họ này chưa kẹp. Pager
 *   Diagnose còn bấm được trong lúc tải theo totalPages cũ.
 *
 * Họ đã đúng, khóa giữ: ProductUnit/WardHead/Agri select reload
 * cùng danh sách (nhãn khớp dòng đang hiện, WardHead ghi vai đã
 * nạp loadedXz, lỗi xóa list), PermissionTree/ApplicationOrganizeAuth
 * nhãn hiện X/total chỉ khi total>length sau nạp 1 lần, NoticeCenter
 * count sau guard res + lỗi xóa res, search Medicine/Charge/
 * Material/Supplier pageState fail-closed trang vượt cuối + nhãn
 * chỉ khi rows>0, Catalog/home safePage, BaseCrud qx nhãn trang
 * hiện tại trung thực.
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/jqGrid
 * server-side — kết quả lọc cũ không trình như kết quả lọc mới,
 * trang vượt cuối kẹp về trang cuối thật và tải lại (mẫu
 * clampedPagedPage dot-2648). Không đổi payload/nghiệp vụ/org-scope;
 * X-36 giữ PARTIAL (đối chiếu live 66 grid với count DB + vendor
 * DDL là residual web-checker/parent, nhóm 3/4 chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2651 review118 X-36 nhãn đếm/trang còn lại', () => {
  it('MedicineBhyt xóa kết quả/nhãn đếm cũ khi tra từ khóa mới', () => {
    const src = read('src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
    // Cả 3 panel xóa result trước await: nhãn dòng + bảng cũ không
    // hiện lúc tra mới và không còn cạnh lỗi khi tra thất bại.
    expect(src).toContain('setYb(null);');
    expect(src).toContain('setXnh(null);');
    expect(src).toContain('setNames(null);');
    for (const [clear, fetchCall] of [
      ['setYb(null);', 'fetchYbMedicines'],
      ['setXnh(null);', 'fetchXnhMedicines'],
      ['setNames(null);', 'fetchYbNames'],
    ] as const) {
      expect(src.indexOf(clear)).toBeLessThan(src.indexOf(fetchCall, src.indexOf(clear)));
    }
    // Panel nông thôn mới ghi chú cắt hiển thị như panel thuốc BHYT.
    const xnhLabel = src.slice(src.indexOf('{xnh && !xnh.nullResult'), src.indexOf('{xnh && xnh.rows.length > 0'));
    expect(xnhLabel).toContain('RENDER_CAP');
    expect(xnhLabel).toContain('hiển thị');
  });

  it('User/StaffRelations ẩn nhãn đếm lọc cũ trong lúc tìm', () => {
    for (const [rel, list] of [
      ['src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx', 'userList'],
      ['src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx', 'staffList'],
    ] as const) {
      const src = read(rel);
      expect(src).toContain('const [listLoading, setListLoading] = useState(false);');
      expect(src).toContain('setListLoading(true);');
      // Nhãn hiện X/records chỉ khi không đang tải lọc mới
      // (dot-2663: records null = chưa xác định cũng ẩn nhãn).
      expect(src).toContain(
        `!listLoading && ${list} !== null && records !== null && records > ${list}.length`,
      );
    }
  });

  it('Diagnose/SysDictionary/Users kẹp trang vượt cuối khi thu hẹp', () => {
    expect(clampedPagedPage(2, 1)).toBe(1);
    const diag = read('src/components/DiagnoseLookup.tsx');
    expect(diag).toContain('clampedPagedPage(p, Math.ceil(parsed.total / pageSize))');
    // Pager không bấm theo totalPages cũ trong lúc tải.
    expect(diag).toContain('disabled={loading || page <= 1}');
    expect(diag).toContain('disabled={loading || page >= totalPages}');
    const dict = read('src/components/SysDictionary.tsx');
    expect(dict).toContain('clampedPagedPage(p, pageState.totalPages)');
    const users = read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('clampedPagedPage(page, Math.ceil(pageState.total / pageSize))');
  });

  it('họ đã đúng giữ nguyên (select reload/permission/notice/search)', () => {
    const ward = read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx');
    expect(ward).toContain('wardHeadRole(loadedXz).label');
    for (const rel of [
      'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
      'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
      'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
    ]) {
      // Lỗi tải xóa list nên nhãn đếm không còn cạnh lỗi.
      expect(read(rel)).toContain('setRows(null);');
    }
    expect(read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx')).toContain(
      'rolesTotal > roles.length',
    );
    expect(read('src/components/NoticeCenter.tsx')).toContain('setRes(null);');
  });
});
