import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';
import { StaffExportForm } from '@/components/BaseDot160Tools';

export const metadata: Metadata = {
  title: 'Quản trị người dùng | Base Web',
};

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
      {/* Vòng 37 S4 mẫu 3: tiêu đề trắng, viền xám, xanh #003087 duy nhất, full màn hình — chỉ trình bày, không đổi logic/API/route. */}
      <div className="w-full min-w-0 max-w-none space-y-4">
        <section className="w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white px-4 py-5 text-[#1F2A33] shadow-none sm:px-5">
        <div className="relative min-w-0">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Người dùng</p>
          <h1 className="mt-2 break-words text-2xl font-bold tracking-tight text-[#1F2A33] sm:text-3xl">Quản trị người dùng</h1>
          <p className="mt-2 max-w-none text-sm leading-6 text-[#42525E]">Danh sách người dùng của tổ chức hiện tại — dữ liệu thật từ hệ thống gốc. Bấm mã tài khoản hoặc “Xem chi tiết” để mở hồ sơ người dùng.</p>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Phạm vi trang">
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Dữ liệu thật từ hệ thống gốc</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Tìm theo tên, tài khoản và khoa</li>
            <li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Khóa, mở khóa ở mục quản trị bên dưới</li>
          </ul>
        </div>
        </section>
        <p
          className="rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-6 text-[#1F2A33] shadow-none"
          data-testid="readonly-note"
        >
          Tạo/sửa người dùng và khóa/mở khóa tài khoản ở mục quản trị bên dưới.
        </p>
        <p className="his-alert">
          Cây chọn người dùng theo tổ chức/khoa chưa có dữ liệu — chờ xác minh.
        </p>

        {/* Thẻ hướng dẫn trắng viền xám + mục đánh số: chỉ trình bày, không đổi logic/API/route/testid. */}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Hướng dẫn sử dụng trang">
          <li className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Tra cứu ở mục 01</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Tìm theo tên, tài khoản và khoa; bấm mã tài khoản để mở hồ sơ chi tiết.</p>
          </li>
          <li className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Trạng thái khóa</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Thẻ tổng quan chỉ tính tài khoản đã khóa trên trang đang hiển thị, không suy diễn toàn hệ thống.</p>
          </li>
          <li className="rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị ở mục 02</p>
            <p className="mt-1.5 text-sm leading-6 text-[#1F2A33]">Tạo, sửa, khóa và mở khóa tài khoản thực hiện ở mục quản trị bên dưới.</p>
          </li>
        </ul>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">01</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Danh sách người dùng</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Dữ liệu thật của tổ chức hiện tại, lọc và phân trang theo điều kiện đang chọn.</p>
          </div>
        </div>
        <div className="w-full min-w-0 max-w-none">
          <UsersClient />
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none">02</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[#1F2A33]">Quản trị tài khoản</h2>
            <p className="mt-0.5 text-sm leading-6 text-[#5A6B76]">Tạo, sửa, khóa và mở khóa người dùng qua API gốc; mật khẩu ban đầu chỉ nhập khi tạo mới.</p>
          </div>
        </div>
      <div className="w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
      <BaseCrudClient config={{ title: "Quản trị người dùng", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'User_GetGridJson', idField: 'Id', keywordPlaceholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại', fields: [{ name: 'Account', label: 'Tài khoản' , required: true, placeholder: 'Vui lòng nhập tài khoản'}, { name: 'gh', label: 'Mã nhân viên', hideInForm: true }, { name: 'Name', label: 'Tên nhân viên', hideInForm: true }, { name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }, { name: 'DepartmentName', label: 'Khoa', hideInForm: true }, { name: 'Locked', label: 'Khóa tài khoản', hideInForm: true, valueLabels: { 'true': 'Đã khóa', 'false': 'Chưa khóa' } }, { name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }, { name: 'UserPassword', label: 'Mật khẩu ban đầu', type: 'password', required: true, createOnly: true, submitAs: 'logOnEntity.UserPassword', placeholder: 'Vui lòng nhập mật khẩu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'User_GetFormJson', submitAction: 'User_SubmitForm', note: "Đặt lại mật khẩu người khác không mở qua API dịch vụ vì không kiểm được quyền quản trị viên của người gọi; gán vai trò có trong danh sách cho phép của máy chủ. Phần này mở tạo/sửa + khóa/mở khóa; mật khẩu ban đầu chỉ nhập khi tạo mới như biểu mẫu gốc, sửa không đổi mật khẩu.", rowActions: [{ label: 'Khóa tài khoản', action: 'User_DisabledAccount', params: { keyValue: 'Id' }, confirm: 'Khóa tài khoản này?' }, { label: 'Mở khóa', action: 'User_EnabledAccount', params: { keyValue: 'Id' } }] }} />
      </div>
      <section aria-labelledby="staff-export-heading" className="w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5">
        <h2 id="staff-export-heading" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#1F2A33]">
          Xuất danh sách nhân viên
        </h2>
        <p className="mb-4 mt-1 text-sm leading-6 text-[#5A6B76]">Xuất dữ liệu nhân viên theo đúng biểu mẫu của hệ thống gốc.</p>
        <StaffExportForm />
      </section>
      </div>
    </Shell>
  );
}
