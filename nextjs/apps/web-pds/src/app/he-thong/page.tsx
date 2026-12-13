import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';

export const dynamic = 'force-dynamic';

/**
 * /he-thong — Quản trị hệ thống, PDS — dot-111 #120
 * (copy mẫu dot-56 #61 Base Web; thay stub BlockedPanel BLOCKED-JWT +
 * BlockedActionForm — trang này chính là danh bạ người dùng của PDS).
 * Dữ liệu thật qua BFF GET /api/nguoi-dung (BaseAPI POST
 * api/sysuser/GetSysUserPage bằng JWT theo user thật; demo 6 user khi khóa
 * theo OrganizeId của phiên — BFF khóa org theo session).
 * Gốc .NET: Base ModuleController (9) / RoleController (5) / RoleAuthorizeController (1) /
 * UserController (4 — RevisePassword ở UserController.cs:169, không có form đổi mật khẩu
 * riêng) / StaffController (2) / OrganizeController (2) / SystemManagerController.Index
 * (không có view tương ứng). Trang này chỉ làm phần danh bạ người dùng; các mục
 * vai trò/phân quyền/nhân viên/tổ chức vẫn chưa có dữ liệu — chờ quyết.
 * KHÔNG có nút tạo/sửa/xóa/reset mật khẩu/mở khóa — đó là thao tác ghi, chờ quyết #1.
 * Phần cây chọn user theo org/khoa CHƯA build: GetOrgUserTreeWithDept trả data=null
 * trên mọi biến thể (probe dot-56) — chờ xác minh Sys_Organize/config rồi probe lại.
 */
export default async function SystemPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Quản trị hệ thống: người dùng, vai trò, phân quyền, nhân viên và tổ chức. Không có form đổi mật khẩu
        riêng — đổi mật khẩu qua RevisePassword của quản trị.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Danh bạ người dùng dưới đây là dữ liệu thật qua BaseAPI{' '}
        <code>POST api/sysuser/GetSysUserPage</code>. Bấm Account hoặc “Xem chi tiết” để mở hồ sơ người dùng.
        Các mục vai trò, phân quyền, nhân viên và tổ chức chưa có dữ liệu — chờ quyết.
      </p>
      <p
        className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="readonly-note"
      >
        Chỉ đọc — tạo/sửa user, gán/đổi role, reset mật khẩu, mở khóa tài khoản là ghi, chờ quyết #1.
      </p>
      <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
        Cây chọn user theo org/khoa chưa có dữ liệu (GetOrgUserTreeWithDept trả null) — chờ xác minh.
      </p>
      <div className="mt-4">
        <UsersClient />
      </div>
    </Shell>
  );
}
