import { Shell } from '@/components/Shell';
import { HerpSysLogGrid } from '@/components/HerpSystemViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhat-ky — Nhật ký hệ thống Herp (dot-163): lưới Sys_Log thật qua
 * Herp.API api/Default/GetSysLogGridJson (BFF /api/he-thong?action=log,
 * lọc OrganizeId/TopOrganizeId của phiên).
 */
export default async function HerpSysLogPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhật ký đăng nhập/thao tác của tổ chức (bảng Sys_Log Herp), mới nhất trước. Tìm theo tài
        khoản, phân trang phía máy chủ.
      </p>
      <HerpSysLogGrid />
    </Shell>
  );
}
