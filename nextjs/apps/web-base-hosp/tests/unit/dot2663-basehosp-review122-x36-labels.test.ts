import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2663 (review122 X-36 nhãn đếm/rỗng/total còn lại, slice1):
 * nối dot-2660 (apps/roles total null + prompt 3 trạng thái).
 *
 * Audit còn lại tại base 7c556ba37 — họ select "chọn một bản ghi"
 * còn lại (grep toàn portal, ngoài 2 file dot-2660) đều hiện prompt
 * chọn vô điều kiện: danh sách null (chưa tải/lỗi tải) và rỗng thật
 * đều trông như "có bản ghi để chọn" với select trống:
 * 1) DeptWardClient: depts=null khi đầu/lỗi, rỗng thật đã có span
 *    riêng nhưng option prompt vẫn khẳng định chọn được.
 * 2) UserRelationsClient/StaffRelationsClient: list=null khi
 *    đầu/lỗi, records khởi tạo 0 (tổng giả tiềm ẩn), prompt đáy
 *    "Vui lòng chọn một bản ghi..." hiện cả khi lỗi/rỗng thật;
 *    StaffRelations lỗi tải cơ sở đặt orgList=[] nên nhãn "Cơ sở
 *    của phiên đăng nhập" lẫn với rỗng thật đã xác nhận.
 * 3) ModuleButtonClient: modules=null khi đầu/lỗi (state nút/ủy
 *    quyền đã phân biệt loading/error/loaded từ trước, riêng
 *    select menu chưa), rỗng thật cũng prompt chọn.
 * Nay prompt phân biệt 3 trạng thái null=chưa xác định / rỗng thật
 * / có dữ liệu (prompt gốc), records là `number | null` và bị xóa
 * về null khi lỗi tải (nhãn cắt chỉ khi records đã xác định),
 * nhãn cơ sở lỗi phân biệt với rỗng thật; giữ nguyên văn prompt
 * khi có dữ liệu và nhãn rỗng thật sẵn có.
 *
 * Họ đã đúng, khóa giữ: ApplicationOrganizeAuth/PermissionTree
 * (dot-2660), UserSelectorDialog/Tree nhánh error/loading trước
 * rỗng, NoticeCenter loading/error trước rỗng, select-preview
 * ProductUnit/WardHead/Agri rows=null trước rỗng.
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/jqGrid
 * server-side + mẫu master-data HIS — trạng thái chưa biết (đang
 * tải/lỗi) không bao giờ trình như 0/rỗng/prompt chọn đã xác
 * nhận. Không đổi payload/nghiệp vụ/org-scope, không chạm a11y
 * (slice2) hay validator (slice3); X-36 giữ PARTIAL (đối chiếu
 * live 66 grid với count DB + vendor DDL là residual, nhóm 3/4
 * chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2663 review122 X-36 prompt chọn giả họ select còn lại', () => {
  it('DeptWard/ModuleButton: prompt 3 trạng thái theo list null/rỗng/có dữ liệu', () => {
    const dept = read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
    expect(dept).toContain('Chưa xác định được danh sách khoa/phòng có rỗng hay không.');
    expect(dept).toContain('Chưa có khoa/phòng nào.');
    expect(dept).toContain('Vui lòng chọn một bản ghi');
    // Nhãn rỗng thật sẵn có giữ nguyên văn.
    expect(dept).toContain('Tổ chức hiện tại chưa có khoa/phòng nào để liên kết khu bệnh.');

    const mod = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(mod).toContain('Chưa xác định được danh sách menu có rỗng hay không.');
    expect(mod).toContain('Chưa có menu nào.');
    expect(mod).toContain('Vui lòng chọn một bản ghi');
  });

  it('User/StaffRelations: records null chưa xác định, prompt + nhãn đáy 3 trạng thái', () => {
    const user = read('src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx');
    expect(user).toContain('useState<number | null>(null)');
    expect(user).not.toContain('setRecords] = useState(0)');
    expect(user).toContain('setRecords(null)');
    expect(user).toContain('records !== null && records > userList.length');
    expect(user).toContain('Chưa xác định được danh sách người dùng có rỗng hay không.');
    expect(user).toContain('Chưa có người dùng nào.');
    expect(user).toContain('Vui lòng chọn một bản ghi');

    const staff = read('src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx');
    expect(staff).toContain('useState<number | null>(null)');
    expect(staff).not.toContain('setRecords] = useState(0)');
    expect(staff).toContain('setRecords(null)');
    expect(staff).toContain('records !== null && records > staffList.length');
    expect(staff).toContain('Chưa xác định được danh sách nhân viên có rỗng hay không.');
    expect(staff).toContain('Chưa có nhân viên nào.');
    // Lỗi tải cơ sở phân biệt với rỗng thật "Cơ sở của phiên".
    expect(staff).toContain('Chưa xác định được danh sách cơ sở');
    expect(staff).toContain('Cơ sở của phiên đăng nhập');
  });

  it('họ đã đúng giữ nguyên (dot-2660/UserSelector/Notice/select-preview)', () => {
    expect(read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx')).toContain(
      'Chưa xác định được danh sách ứng dụng có rỗng hay không.',
    );
    const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
    expect(dialog.indexOf('{error ? (')).toBeLessThan(dialog.indexOf('flat.length === 0'));
    const notice = read('src/components/NoticeCenter.tsx');
    expect(notice.indexOf('{loading ? (')).toBeLessThan(notice.indexOf('groups.length === 0'));
    expect(read('src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx')).toContain(
      'rows !== null && rows.length === 0',
    );
  });
});
