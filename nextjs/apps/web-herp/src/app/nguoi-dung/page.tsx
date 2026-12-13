import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { getSysUserPage } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nguoi-dung — Người dùng hệ thống (SysUser/Index). Trang probe LIVE endpoint
 * GetSysUserPage khi tải trang và hiển thị kết quả thật (401 = chặn thật).
 * Gốc .NET Herp: SysUserController chỉ redirect về SystemManage notice (Index/PersonalInfo/Roles/Selector đều không có view riêng) — trang này gộp danh sách + thông tin cá nhân + vai trò. KHÔNG có form đổi mật khẩu (RevisePassword = 0 kết quả trong toàn bộ cây Herp).
 */
export default async function UsersPage() {
  const operator = await requireOperator();
  const probe = await Promise.allSettled([getSysUserPage(1, 1)]);
  const userRes = probe[0];
  const detail = userRes.status === 'rejected' ? String(userRes.reason) : `${userRes.value.total} người dùng`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Người dùng hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Người dùng hệ thống, vai trò và thông tin cá nhân. Trang gốc .NET không có biểu mẫu riêng cho
        các mục này (trả thông báo SysManageNotice) — trang này gộp danh sách, vai trò và thông tin cá nhân.
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được danh sách người dùng"
        endpoint="POST api/sysuser/GetSysUserPage (BaseAPI, cần JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
      <div className="mt-4" data-testid="users-probe">
        <AppTable
          caption="Kết quả probe endpoint người dùng"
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
        Thông tin cá nhân và vai trò của bạn chưa hiển thị được vì cùng cần JWT (`GetUserInfo` /
        `BuildLoginStatusOpr`). Không có chức năng đổi mật khẩu trong portal Herp — đổi mật khẩu thực
        hiện ở cổng quản trị (HOSP/SSO) khi có.
      </p>
    </Shell>
  );
}
