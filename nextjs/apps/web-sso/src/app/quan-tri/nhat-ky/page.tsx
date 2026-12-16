import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { SysLogClient } from './SysLogClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nhat-ky — Nhật ký hệ thống SSO (dot-193): lưới Sys_Log thật qua
 * BaseAPI api/ssoadmin/GetSysLogGridJson (BFF /api/quan-tri/sso-admin, lọc
 * TopOrganizeId của phiên, che secret trong Description ở BFF).
 */
export default async function LogPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhật ký đăng nhập/thao tác của tổ chức (bảng Sys_Log), mới nhất trước. Tìm theo tài khoản,
        phân trang phía máy chủ.
      </p>
      <div className="mt-4">
        <SysLogClient />
      </div>
    </Shell>
  );
}
