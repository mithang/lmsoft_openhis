import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-157: trang thật thay BlockedPanel, dữ liệu gốc qua Sett.API parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò / Phân quyền</h1>
      <p className="mt-1 text-sm text-slate-600">SysRole gốc: vai trò thật (Sys_Role Base) đọc/thêm/sửa/xóa mềm, guard Administrator + đang gán user thì không xóa. Gán quyền chi tiết ở cổng SSO.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách vai trò', action: 'SysRole_GetGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã vai trò)' }],
          columns: [{ key: 'Name', label: 'Tên vai trò' }, { key: 'Code', label: 'Mã' }, { key: 'Description', label: 'Mô tả' }, { key: 'soUser', label: 'Số user' }, { key: 'soQuyen', label: 'Số quyền' }], rowAction: { label: 'Xóa vai trò', action: 'SysRole_DeleteForm', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa mềm vai trò này?' } },
        { title: 'Thêm vai trò', action: 'SysRole_SubmitForm',
          fields: [{ name: 'Name', label: 'Tên vai trò' }, { name: 'Code', label: 'Mã vai trò' }, { name: 'Description', label: 'Mô tả' }],
          columns: [{ key: 'Code', label: 'Mã' }], submitLabel: 'Thêm vai trò', confirm: 'Thêm vai trò mới?' },
      ]} />
    </Shell>
  );
}
