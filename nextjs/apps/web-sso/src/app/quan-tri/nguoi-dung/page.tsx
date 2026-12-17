import { friendlyErrorMessage } from '@his-next/i18n';
import { ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { SysUserClient } from './SysUserClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung — Người dùng hệ thống (SysManage/User/Index).
 * ĐÃ MỞ KHÓA ở dot-63 (#85, mục 6) — chỉ đọc, dữ liệu thật qua BaseAPI bằng
 * JWT theo user thật: `GetSysUserPage` phân trang server, demo total=6 user
 * (bacsi, xzadmin, dieuduong, thungan, duocsi, 000000), 5/trang.
 * Caveat: action SSO gốc dùng `GetSatffVOListByOrgorKeyvalue` (không có
 * endpoint BaseAPI) — đường build là `GetSysUserPage`, shape khác (SysUserVO),
 * BFF map lại field, không dùng nguyên shape SSO.
 * SSO KHÔNG có chức năng đổi mật khẩu trong code (không có action
 * RevisePassword ở bất kỳ controller nào của SSO) — không port form đổi mật
 * khẩu, không bịa đường đổi mật khẩu.
 */
export default async function SysUserPage() {
  const operator = await requireOperator();
  let rows: Awaited<ReturnType<typeof getSysUserPage>>['rows'] = [];
  let total = 0;
  let loadError: string | null = null;
  try {
    const res = await getSysUserPage(operator, 1, 5, '');
    rows = res.rows;
    total = res.total;
  } catch (e) {
    loadError = friendlyErrorMessage(e, 'Không tải được danh sách người dùng');
  }
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách người dùng theo cơ sở (grid gốc .NET), chọn người dùng và gán vai trò ở các trang
        con bên dưới — dữ liệu thật qua BaseAPI <code>Dữ liệu thật qua API</code> (chỉ
        đọc). Nguồn khác action SSO gốc (xem ghi chú dưới bảng) — hiển thị đúng shape đã map, không
        bịa thêm trường.
      </p>
      {loadError ? (
        <div className="mt-4" data-testid="users-error">
          <ErrorState title="Không tải được danh sách người dùng" description={loadError} />
        </div>
      ) : (
        <SysUserClient initialRows={rows} initialTotal={total} />
      )}
      <p className="mt-4 text-sm text-slate-600">
        SSO không có chức năng đổi mật khẩu trong code (không có action RevisePassword) — trang này
        không có form đổi mật khẩu. Đổi mật khẩu (nếu có) thuộc cổng quản trị khác, không bịa đường
        dẫn ở đây.
      </p>
    </Shell>
  );
}
