import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { Shell } from '@/components/Shell';
import { UsersClient } from './UsersClient';
import { ChangePasswordClient } from './ChangePasswordClient';
import { AdminResetPasswordClient } from './AdminResetPasswordClient';
import { UserRelationsClient } from './UserRelationsClient';
import { UserSelectorTree } from './UserSelectorTree';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Người dùng hệ thống | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /nguoi-dung — Người dùng hệ thống (SysUser/Index), Base HOSP — dot-114 #126
 * (copy mẫu dot-56 #61 Base Web; thay stub BlockedPanel BLOCKED-JWT).
 * Dữ liệu thật qua BFF GET /api/nguoi-dung (BaseAPI POST
 * api/sysuser/GetSysUserPage bằng JWT theo user thật; demo 6 user khi khóa
 * theo OrganizeId của phiên — BFF khóa org theo session).
 * Thay stub cũ (dot-114 #126). Đổi mật khẩu cá nhân (PersonalInfo gốc,
 * User/SubmitPersonalPassword) ở mục cuối trang từ dot-2396 (X-26/A350);
 * đặt lại mật khẩu người khác (RevisePassword gốc, dot-2854 nối UI
 * caller + mật khẩu tạm sinh ngẫu nhiên; must-change dot-2865 ép
 * đổi ở lần đăng nhập kế qua phiên hạn chế /doi-mat-khau) ở mục
 * quản trị bên dưới.
 * Cây chọn người dùng theo cơ sở/khoa (User_GetSysUserSelectorTree,
 * User/Selector gốc) ở mục cuối trang từ dot-2409; GetOrgUserTreeWithDept
 * (action khác) vẫn trả data=null trên mọi biến thể (probe dot-56).
 */
export default async function UsersPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-2922 (review163 X-21): scoped 44px cho control do component dùng chung render trên route này (BaseCrud/export/ErrorState) — không sửa shared/globals/Shell; hộp checkbox 44px, glyph giữ 24px qua padding, label min-h 44px. */}
      <div className="tc5-scope w-full max-w-none [&_button]:min-h-[44px] [&_input]:min-h-[44px] [&_select]:min-h-[44px] [&_textarea]:min-h-[44px] [&_label]:min-h-[44px] [&_input[type=checkbox]]:h-11 [&_input[type=checkbox]]:w-11 [&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer [&_input[type=checkbox]]:p-2.5 [&_input[type=radio]]:h-11 [&_input[type=radio]]:w-11 [&_input[type=radio]]:p-2.5">
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="nguoi-dung"
        description="Danh sách người dùng của tổ chức hiện tại — dữ liệu thật từ hệ thống gốc. Bấm mã tài khoản hoặc “Xem chi tiết” để mở hồ sơ người dùng."
        chips={['Theo tổ chức hiện tại', 'Dữ liệu thật từ hệ thống gốc', 'Hồ sơ người dùng']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      </ToChucHero>
      <p
        className="mb-4 rounded-lg border border-slate-200 border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 shadow-sm"
        data-testid="readonly-note"
      >
        Tạo/sửa người dùng và khóa/mở khóa tài khoản ở mục quản trị bên dưới.
      </p>
      <div className="mt-4">
        <UsersClient />
      </div>
      <BaseCrudClient config={{ title: "Quản trị người dùng", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'User_GetGridJson', detailsReadonly: true, detailsFields: ['Account', 'zt', 'px'], detailsZtSelect: true, detailsLabels: { zt: 'Cho phép đăng nhập' }, idField: 'Id', keywordPlaceholder: 'Họ tên/Tài khoản/Mã nhân viên/Điện thoại', fields: [{ name: 'Account', label: 'Tài khoản', required: true, placeholder: 'Vui lòng nhập tài khoản' }, { name: 'gh', label: 'Mã nhân viên', hideInForm: true }, { name: 'Name', label: 'Họ tên', hideInForm: true }, { name: 'DepartmentName', label: 'Tên khoa', hideInForm: true }, { name: 'OrganizeName', label: 'Tên cơ sở', hideInForm: true }, { name: 'Locked', label: 'Cho phép đăng nhập', hideInForm: true }, { name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }, { name: 'UserPassword', label: 'Mật khẩu ban đầu', type: 'password', required: true, createOnly: true, submitAs: 'logOnEntity.UserPassword', placeholder: 'Vui lòng nhập mật khẩu' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'User_GetFormJson', submitAction: 'User_SubmitForm', note: "Tổng số lưới này theo phạm vi cơ sở của phiên: cơ sở cấp cao nhất gồm mọi tài khoản, không gồm tài khoản admin, kể cả tài khoản chưa gắn nhân viên; cơ sở con chỉ gồm người dùng đã gắn nhân viên thuộc cơ sở đó, nên tổng hai phạm vi có thể khác nhau. Đặt lại mật khẩu người khác ở mục quản trị bên dưới, chỉ quản trị viên, có ghi nhật ký; gán vai trò có trong danh sách cho phép của máy chủ. Phần này mở tạo/sửa + khóa/mở khóa; mật khẩu ban đầu chỉ nhập khi tạo mới như biểu mẫu gốc, sửa không đổi mật khẩu.", rowActions: [{ label: 'Khóa tài khoản', action: 'User_DisabledAccount', params: { keyValue: 'Id' }, confirm: 'Khóa tài khoản này?' }, { label: 'Mở khóa', action: 'User_EnabledAccount', params: { keyValue: 'Id' } }] }} />
      <UserRelationsClient />
      <UserSelectorTree />
      <AdminResetPasswordClient />
      <ChangePasswordClient account={operator.userCode ?? operator.userName ?? ''} />
      </div>
    </Shell>
  );
}
