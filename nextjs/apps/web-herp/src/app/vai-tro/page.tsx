import { Shell } from '@/components/Shell';
import { HerpSysRoleGrid } from '@/components/HerpSystemViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vai-tro — Vai trò hệ thống Herp (dot-163): lưới Sys_Role thật chỉ-đọc
 * qua Herp.API api/Default/GetSysRoleGridJson (BFF /api/he-thong?action=role).
 * Thêm/sửa/xóa vai trò + gán quyền làm ở cổng SSO/quản trị, không ở trang này.
 */
export default async function HerpSysRolePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò</h1>
      <p className="mt-1 text-sm text-slate-600">
        Vai trò hệ thống của tổ chức (bảng Sys_Role Herp, chỉ đọc tại cổng Herp). Thêm/sửa/xóa vai
        trò và gán quyền/người dùng làm ở cổng quản trị SSO.
      </p>
      <HerpSysRoleGrid />
    </Shell>
  );
}
