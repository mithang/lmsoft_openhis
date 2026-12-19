import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-157: trang thật thay BlockedPanel, dữ liệu gốc qua Sett.API. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò / Phân quyền</h1>
      <p className="mt-1 text-sm text-slate-600">Vai trò thật đọc/thêm/sửa/xóa mềm, guard + đang gán người dùng thì không xóa. Gán quyền chi tiết ở cổng SSO.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách vai trò', action: 'SysRole_GetGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã vai trò)'}],
          columns: [{ key: 'Name', label: 'Tên vai trò' }, { key: 'Code', label: 'Mã' }, { key: 'Description', label: 'Mô tả' }, { key: 'soUser', label: 'Số người dùng' }, { key: 'soQuyen', label: 'Số quyền' }], rowAction: { label: 'Xóa vai trò', action: 'SysRole_DeleteForm', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa mềm vai trò này?' } },
        { title: 'Thêm vai trò', action: 'SysRole_SubmitForm',
          fields: [{ name: 'Name', label: 'Tên vai trò', required: true }, { name: 'Code', label: 'Mã vai trò', required: true }, { name: 'Description', label: 'Mô tả', type: 'textarea' }],
          columns: [{ key: 'code', label: 'Mã' }], submitLabel: 'Thêm vai trò', confirm: 'Thêm vai trò mới?' },
              // dot-158 phần 5
        // dot-1299 (W93): UserTree158 select u.Account,...,s.Name staffName,
        // s.DepartmentCode qua Q() -> dictionary key nguyên văn r.GetName(i);
        // Newtonsoft không camelCase dictionary key nên cột Tài khoản đọc
        // 'Account' (trước đọc 'mã tài khoản' — không tồn tại nên luôn trống).
        { title: 'Người dùng hệ thống', action: 'User_GetSysUserSelectorTree', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Tài khoản/họ tên' }],
          columns: [{ key: 'Account', label: 'Tài khoản' }, { key: 'staffName', label: 'Họ tên' }, { key: 'DepartmentCode', label: 'Khoa' }] },
        { title: 'Vai trò của người dùng', action: 'User_Roles',
          fields: [{ name: 'account', label: 'Tài khoản', required: true }],
          columns: [{ key: 'roleName', label: 'Vai trò' }, { key: 'roleCode', label: 'Mã' }, { key: 'RoleId', label: 'Mã vai trò' }] },
        { title: 'Gán/gỡ vai trò', action: 'Role_submitRoleUser',
          // dot-226: mode trống=gán nên không required (dot-223 gắn required chặn gán); select đúng 2 giá trị backend nhận (dot-195).
          fields: [{ name: 'account', label: 'Tài khoản', required: true }, { name: 'roleId', label: 'Mã vai trò', required: true }, { name: 'mode', label: 'Chế độ', type: 'select', options: [{ value: '', label: 'Gán vai trò' }, { value: 'remove', label: 'Gỡ vai trò' }] }],
          columns: [{ key: 'account', label: 'Tài khoản' }, { key: 'roleId', label: 'Mã vai trò' }], submitLabel: 'Thực hiện', confirm: 'Gán/gỡ vai trò này?' },
      ]} />
    </Shell>
  );
}
