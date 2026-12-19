import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';
import { StaffExportForm } from '@/components/BaseDot160Tools';

export const dynamic = 'force-dynamic';

/**
 * Quản trị người dùng — trang bảng chỉ-đọc (dot-56 #61, Base Web).
 * Dữ liệu thật qua BFF GET /api/nguoi-dung (BaseAPI POST api/sysuser/GetSysUserPage,
 * probe dot-56: 7 user không org / 6 user khi khóa theo OrganizeId của phiên — BFF
 * khóa org theo session nên bảng này có 6 user).
 * KHÔNG có nút tạo/sửa/xóa/reset mật khẩu/mở khóa — đó là thao tác ghi, chờ quyết #1.
 * Phần cây chọn user theo org/khoa CHƯA build: GetOrgUserTreeWithDept trả data=null
 * trên mọi biến thể (probe dot-56) — chờ xác minh Sys_Organize/config rồi probe lại.
 */
export default async function UsersPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị người dùng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách người dùng của tổ chức hiện tại — dữ liệu thật từ hệ thống gốc. Bấm mã tài khoản hoặc “Xem chi tiết” để mở hồ sơ người dùng.
      </p>
      <p
        className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        data-testid="readonly-note"
      >
        Tạo/sửa người dùng và khóa/mở khóa tài khoản ở mục quản trị bên dưới.
      </p>
      <p className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
        Cây chọn người dùng theo tổ chức/khoa chưa có dữ liệu — chờ xác minh.
      </p>
      <div className="mt-4">
        <UsersClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị người dùng", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'User_GetGridJson', idField: 'Id', keywordPlaceholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại', fields: [{ name: 'Account', label: 'Tài khoản' , required: true, placeholder: 'Vui lòng nhập tài khoản'}, { name: 'gh', label: 'Mã nhân viên', hideInForm: true }, { name: 'Name', label: 'Tên nhân viên', hideInForm: true }, { name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }, { name: 'DepartmentName', label: 'Khoa', hideInForm: true }, { name: 'Locked', label: 'Khóa tài khoản', hideInForm: true, valueLabels: { 'true': 'Đã khóa', 'false': 'Chưa khóa' } }, { name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }, { name: 'UserPassword', label: 'Mật khẩu ban đầu', type: 'password', required: true, createOnly: true, submitAs: 'logOnEntity.UserPassword', placeholder: 'Vui lòng nhập mật khẩu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'User_GetFormJson', submitAction: 'User_SubmitForm', note: "Đặt lại mật khẩu người khác không mở qua API dịch vụ vì không kiểm được quyền quản trị viên của người gọi; gán vai trò có trong danh sách cho phép của máy chủ. Phần này mở tạo/sửa + khóa/mở khóa; mật khẩu ban đầu chỉ nhập khi tạo mới như biểu mẫu gốc, sửa không đổi mật khẩu.", rowActions: [{ label: 'Khóa tài khoản', action: 'User_DisabledAccount', params: { keyValue: 'Id' }, confirm: 'Khóa tài khoản này?' }, { label: 'Mở khóa', action: 'User_EnabledAccount', params: { keyValue: 'Id' } }] }} />
      <StaffExportForm />
    </Shell>
  );
}
