import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/nguoi-dung — Người dùng hệ thống (SysManage/User/Index).
 * Gốc .NET: grid người dùng qua domain service ISysUserDmnService của SSO Web
 * (GetPagintionGridJson) → BLOCKED-NO-API. Trang probe LIVE endpoint BaseAPI
 * tương ứng (GetSysUserPage — cần JWT) và hiển thị kết quả thật.
 * SSO KHÔNG có chức năng đổi mật khẩu trong code (không có action
 * RevisePassword ở bất kỳ controller nào của SSO) — không port form đổi mật
 * khẩu, không bịa đường đổi mật khẩu.
 */
export default async function SysUserPage() {
  const operator = await requireOperator();
  const probe = await Promise.allSettled([getSysUserPage(1, 1)]);
  const userRes = probe[0];
  const detail = userRes.status === 'rejected' ? String(userRes.reason) : `${userRes.value.total} người dùng`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách người dùng theo cơ sở (grid gốc .NET), chọn người dùng và gán vai trò ở các trang
        con bên dưới. Thông tin cá nhân / vai trò của bạn chưa hiển thị được vì cùng cần JWT
        (`GetUserInfo` / `BuildLoginStatusOpr`).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được danh sách người dùng"
        endpoint="SysManage/User/GetPagintionGridJson (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cho người dùng (BaseAPI hoặc API riêng), hoặc giữ quản trị người dùng ở bản .NET."
      />
      <div className="mt-4" data-testid="users-probe">
        <AppTable
          caption="Kết quả probe endpoint người dùng (BaseAPI)"
          columns={[
            { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
            { key: 'endpoint', header: 'Endpoint', render: (r) => r.endpoint },
            { key: 'status', header: 'Trạng thái', render: (r) => r.status },
            { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
          ]}
          rows={[{ name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', status: userRes.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)', detail }]}
          emptyTitle="Không có kết quả probe"
        />
      </div>
      <p className="mt-4 text-sm text-slate-600">
        SSO không có chức năng đổi mật khẩu trong code (không có action RevisePassword) — trang này
        không có form đổi mật khẩu. Đổi mật khẩu (nếu có) thuộc cổng quản trị khác, không bịa đường
        dẫn ở đây.
      </p>
    </Shell>
  );
}
