import { requireOperator } from '@/lib/require-operator';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';

export const dynamic = 'force-dynamic';

/**
 * /nguoi-dung — Người dùng hệ thống (SysUser/Index), Herp — dot-111 #120
 * (copy mẫu dot-56 #61 Base Web; thay stub BlockedPanel BLOCKED-JWT).
 * Dữ liệu thật qua BFF GET /api/nguoi-dung (BaseAPI POST
 * api/sysuser/GetSysUserPage bằng JWT theo user thật; demo 6 user khi khóa
 * theo OrganizeId của phiên — BFF khóa org theo session).
 * Gốc .NET Herp: SysUserController chỉ redirect về SystemManage notice
 * (Index/PersonalInfo/Roles/Selector đều không có view riêng) — trang này gộp
 * danh sách + thông tin cá nhân + vai trò. KHÔNG có form đổi mật khẩu
 * (RevisePassword = 0 kết quả trong toàn bộ cây Herp).
 * KHÔNG có nút tạo/sửa/xóa/reset mật khẩu/mở khóa — đó là thao tác ghi, chờ quyết #1.
 * Phần cây chọn user theo org/khoa CHƯA build: GetOrgUserTreeWithDept trả data=null
 * trên mọi biến thể (probe dot-56) — chờ xác minh Sys_Organize/config rồi probe lại.
 */
export default async function UsersPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách người dùng của tổ chức hiện tại — dữ liệu thật qua BaseAPI{' '}
        <code>POST api/sysuser/GetSysUserPage</code>. Bấm Account hoặc “Xem chi tiết” để mở hồ sơ người dùng.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Trang gốc .NET không có biểu mẫu riêng cho các mục này (trả thông báo SysManageNotice) — trang này gộp
        danh sách, vai trò và thông tin cá nhân.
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
