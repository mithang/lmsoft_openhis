import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong — Quản trị hệ thống.
 * Gốc .NET: SysUserController (6 action) + SysRoleController (6 action)
 */
export default async function HeThongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">Người dùng (SysUser) và vai trò (SysRole) của CIS. CIS không có form đổi mật khẩu (RevisePassword = 0 kết quả trong cây CIS) — không port form đổi mật khẩu.</p>
      <CisWorkspace slug="he-thong" />
    </Shell>
  );
}
