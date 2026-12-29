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
      {/* dot-3363 slice 2/6 vòng 4: hero premium ocean (#073B5C/#0A5C8C + trắng sạch, token vòng 3), chỉ trình bày — không đổi logic/API/route. */}
      <div className="min-w-0 max-w-full space-y-5">
        <section className="relative overflow-hidden rounded-2xl bg-[image:var(--his-gradient-sidebar)] px-5 py-6 text-white shadow-[var(--his-shadow-md)] sm:px-7 sm:py-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border border-white/15" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--his-sidebar-group)]">Quản trị nền tảng · Người dùng</p>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Quản trị người dùng</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--his-sidebar-text)]">Danh sách người dùng của tổ chức hiện tại — dữ liệu thật từ hệ thống gốc. Bấm mã tài khoản hoặc “Xem chi tiết” để mở hồ sơ người dùng.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Dữ liệu thật từ hệ thống gốc</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Tìm theo tên, tài khoản và khoa</li>
            <li className="inline-flex min-h-[28px] items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white">Khóa, mở khóa ở mục quản trị bên dưới</li>
          </ul>
        </div>
        </section>
        <p
          className="rounded-xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900 shadow-[var(--his-shadow-sm)]"
          data-testid="readonly-note"
        >
          Tạo/sửa người dùng và khóa/mở khóa tài khoản ở mục quản trị bên dưới.
        </p>
        <p className="his-alert">
          Cây chọn người dùng theo tổ chức/khoa chưa có dữ liệu — chờ xác minh.
        </p>
        <div className="min-w-0 max-w-full">
          <UsersClient />
        </div>
      <BaseCrudClient config={{ title: "Quản trị người dùng", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'User_GetGridJson', idField: 'Id', keywordPlaceholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại', fields: [{ name: 'Account', label: 'Tài khoản' , required: true, placeholder: 'Vui lòng nhập tài khoản'}, { name: 'gh', label: 'Mã nhân viên', hideInForm: true }, { name: 'Name', label: 'Tên nhân viên', hideInForm: true }, { name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }, { name: 'DepartmentName', label: 'Khoa', hideInForm: true }, { name: 'Locked', label: 'Khóa tài khoản', hideInForm: true, valueLabels: { 'true': 'Đã khóa', 'false': 'Chưa khóa' } }, { name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }, { name: 'UserPassword', label: 'Mật khẩu ban đầu', type: 'password', required: true, createOnly: true, submitAs: 'logOnEntity.UserPassword', placeholder: 'Vui lòng nhập mật khẩu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'User_GetFormJson', submitAction: 'User_SubmitForm', note: "Đặt lại mật khẩu người khác không mở qua API dịch vụ vì không kiểm được quyền quản trị viên của người gọi; gán vai trò có trong danh sách cho phép của máy chủ. Phần này mở tạo/sửa + khóa/mở khóa; mật khẩu ban đầu chỉ nhập khi tạo mới như biểu mẫu gốc, sửa không đổi mật khẩu.", rowActions: [{ label: 'Khóa tài khoản', action: 'User_DisabledAccount', params: { keyValue: 'Id' }, confirm: 'Khóa tài khoản này?' }, { label: 'Mở khóa', action: 'User_EnabledAccount', params: { keyValue: 'Id' } }] }} />
        <StaffExportForm />
      </div>
    </Shell>
  );
}
