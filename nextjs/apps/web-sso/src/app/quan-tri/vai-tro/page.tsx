import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { RoleClient } from './RoleClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/vai-tro — Vai trò hệ thống (SysManage/SysRole/Index + Form),
 * dot-142 đóng giống gốc: GetGridJson/GetFormJson/SubmitForm/DeleteForm,
 * cây quyền GetPermissionTree, gán người dùng submitRoleUser — qua BaseAPI
 * api/ssoadmin bọc ISysRoleDmnService/IUserRoleAuthDmnService gốc.
 */
export default async function SysRolePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách vai trò theo cơ sở, cây quyền (menu + nút) của từng vai trò, gán người dùng vào
        vai trò — dữ liệu thật qua domain service gốc của SSO. <Link prefetch={false} className="underline" href="/quan-tri/nhat-ky">Nhật ký hệ thống</Link>
      </p>
      <RoleClient />
    </Shell>
  );
}
