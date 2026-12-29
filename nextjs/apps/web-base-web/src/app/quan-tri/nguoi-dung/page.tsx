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

        {/* dot-3370 slice 2/6 vòng 5 (senior tự approve, mẫu HIS/EMR quản trị: hero → thẻ hướng dẫn → mục đánh số tra cứu/quản trị): chỉ trình bày, không đổi logic/API/route/testid. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Tra cứu ở mục 01</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Tìm theo tên, tài khoản và khoa; bấm mã tài khoản để mở hồ sơ chi tiết.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Trạng thái khóa</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Thẻ tổng quan chỉ tính tài khoản đã khóa trên trang đang hiển thị, không suy diễn toàn hệ thống.</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Quản trị ở mục 02</p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--his-ocean-text)]">Tạo, sửa, khóa và mở khóa tài khoản thực hiện ở mục quản trị bên dưới.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] text-sm font-extrabold text-white shadow-[var(--his-shadow-sm)]">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">Danh sách người dùng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Dữ liệu thật của tổ chức hiện tại, lọc và phân trang theo điều kiện đang chọn.</p>
          </div>
        </div>
        <div className="min-w-0 max-w-full">
          <UsersClient />
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[image:var(--his-gradient-primary)] text-sm font-extrabold text-white shadow-[var(--his-shadow-sm)]">02</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">Quản trị tài khoản</h2>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Tạo, sửa, khóa và mở khóa người dùng qua API gốc; mật khẩu ban đầu chỉ nhập khi tạo mới.</p>
          </div>
        </div>
      <div className="min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-[var(--his-shadow-sm)] sm:p-5">
      <BaseCrudClient config={{ title: "Quản trị người dùng", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'User_GetGridJson', idField: 'Id', keywordPlaceholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại', fields: [{ name: 'Account', label: 'Tài khoản' , required: true, placeholder: 'Vui lòng nhập tài khoản'}, { name: 'gh', label: 'Mã nhân viên', hideInForm: true }, { name: 'Name', label: 'Tên nhân viên', hideInForm: true }, { name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }, { name: 'DepartmentName', label: 'Khoa', hideInForm: true }, { name: 'Locked', label: 'Khóa tài khoản', hideInForm: true, valueLabels: { 'true': 'Đã khóa', 'false': 'Chưa khóa' } }, { name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }, { name: 'UserPassword', label: 'Mật khẩu ban đầu', type: 'password', required: true, createOnly: true, submitAs: 'logOnEntity.UserPassword', placeholder: 'Vui lòng nhập mật khẩu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'User_GetFormJson', submitAction: 'User_SubmitForm', note: "Đặt lại mật khẩu người khác không mở qua API dịch vụ vì không kiểm được quyền quản trị viên của người gọi; gán vai trò có trong danh sách cho phép của máy chủ. Phần này mở tạo/sửa + khóa/mở khóa; mật khẩu ban đầu chỉ nhập khi tạo mới như biểu mẫu gốc, sửa không đổi mật khẩu.", rowActions: [{ label: 'Khóa tài khoản', action: 'User_DisabledAccount', params: { keyValue: 'Id' }, confirm: 'Khóa tài khoản này?' }, { label: 'Mở khóa', action: 'User_EnabledAccount', params: { keyValue: 'Id' } }] }} />
      </div>
      <section aria-labelledby="staff-export-heading" className="min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-[var(--his-shadow-sm)] sm:p-5">
        <h2 id="staff-export-heading" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">
          <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
          Xuất danh sách nhân viên
        </h2>
        <p className="mb-4 mt-1 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Xuất dữ liệu nhân viên theo đúng biểu mẫu của hệ thống gốc.</p>
        <StaffExportForm />
      </section>
      </div>
    </Shell>
  );
}
