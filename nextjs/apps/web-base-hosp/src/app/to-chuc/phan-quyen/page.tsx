import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { PermissionTreeClient } from './PermissionTreeClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân quyền vai trò | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân quyền vai trò (RoleAuthorize) — dot-2414 (review16, P0): chọn
 * vai trò -> cây quyền GetPermissionTree (checkstate = quyền đã gán)
 * -> lưu Role_SubmitForm kèm permissionIds, cùng contract bước 2 form
 * vai trò gốc. Trước đây bảng generic gõ tay roleId, không lưu được.
 * Dữ liệu thật qua BFF /api/base ← BaseController HOSP.API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân quyền vai trò</h1>
      <PermissionTreeClient />
    </Shell>
  );
}
