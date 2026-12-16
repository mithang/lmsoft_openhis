import { Shell } from '@/components/Shell';
import { RoleGrid } from '@/components/SsoAdminGrids';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** Cổng SSO Next.js — nơi CRUD vai trò thật; cấu hình theo môi trường triển khai. */
const SSO_NEXT_URL = (process.env.NEXT_PUBLIC_SSO_NEXT_URL ?? 'http://127.0.0.1:3520').replace(/\/$/, '');
const SSO_ROLE_CRUD_URL = `${SSO_NEXT_URL}/quan-tri/vai-tro`;

/**
 * /he-thong/vai-tro — Vai trò hệ thống MRMS (dot-162): lưới thật chỉ-đọc
 * qua BaseAPI api/ssoadmin/GetRoleGridJson (BFF /api/sso-admin). Gốc .NET
 * SysRole chỉ là thông báo trỏ sang SSO — CRUD vai trò ở cổng SSO.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vai trò hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Vai trò hệ thống của tổ chức (chỉ đọc tại cổng MRMS). Thêm/sửa/xóa vai trò, gán quyền và
        gán người dùng làm ở cổng SSO:{' '}
        <a href={SSO_ROLE_CRUD_URL} className="font-medium text-teal-800 underline" target="_blank" rel="noreferrer">
          Quản trị vai trò trên cổng SSO
        </a>
        .
      </p>
      <div className="mt-4">
        <RoleGrid />
      </div>
    </Shell>
  );
}
