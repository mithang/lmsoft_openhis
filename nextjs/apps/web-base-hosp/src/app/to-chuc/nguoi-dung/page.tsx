import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';

export const dynamic = 'force-dynamic';

/**
 * /nguoi-dung — Người dùng hệ thống (SysUser/Index), Base HOSP — dot-114 #126
 * (copy mẫu dot-56 #61 Base Web; thay stub BlockedPanel BLOCKED-JWT).
 * Dữ liệu thật qua BFF GET /api/nguoi-dung (BaseAPI POST
 * api/sysuser/GetSysUserPage bằng JWT theo user thật; demo 6 user khi khóa
 * theo OrganizeId của phiên — BFF khóa org theo session).
 * Thay stub cũ (dot-114 #126). KHÔNG có form đổi mật khẩu/gán vai trò ở đây.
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
      <p
        className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="readonly-note"
      >
        Tạo/sửa user và khóa/mở khóa tài khoản ở mục quản trị bên dưới.
      </p>
      <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
        Cây chọn user theo org/khoa chưa có dữ liệu (GetOrgUserTreeWithDept trả null) — chờ xác minh.
      </p>
      <div className="mt-4">
        <UsersClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị người dùng", description: "Đọc/ghi thật qua BaseController (User) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'User_GetGridJson', idField: 'Id', fields: [{ name: 'Account', label: 'Tài khoản' , required: true}, { name: 'UserPassword', label: 'Mật khẩu ban đầu', type: 'password', required: true, createOnly: true, submitAs: 'logOnEntity.UserPassword', placeholder: 'Vui lòng nhập mật khẩu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'User_GetFormJson', submitAction: 'User_SubmitForm', note: "Đặt lại mật khẩu người khác (SubmitRevisePassword) không mở qua API dịch vụ vì không kiểm được quyền admin của người gọi; gán vai trò (UpdateUserRole) có trong allowlist BFF. Trang này mở tạo/sửa + khóa/mở khóa; mật khẩu ban đầu chỉ nhập khi tạo mới như form gốc, sửa không đổi mật khẩu.", rowActions: [{ label: 'Khóa tài khoản', action: 'User_DisabledAccount', params: { keyValue: 'Id' }, confirm: 'Khóa tài khoản này?' }, { label: 'Mở khóa', action: 'User_EnabledAccount', params: { keyValue: 'Id' } }] }} />
    </Shell>
  );
}
