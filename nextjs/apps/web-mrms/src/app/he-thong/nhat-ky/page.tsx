import { Shell } from '@/components/Shell';
import { SysLogGrid } from '@/components/SsoAdminGrids';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /he-thong/nhat-ky — Nhật ký hệ thống MRMS (dot-162): lưới Sys_Log thật
 * qua BaseAPI api/ssoadmin/GetSysLogGridJson (BFF /api/sso-admin, lọc
 * TopOrganizeId của phiên). Gốc .NET SysLog chỉ là thông báo.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhật ký đăng nhập/thao tác của tổ chức (bảng Sys_Log), mới nhất trước. Tìm theo tài khoản,
        phân trang phía máy chủ.
      </p>
      <div className="mt-4">
        <SysLogGrid />
      </div>
    </Shell>
  );
}
