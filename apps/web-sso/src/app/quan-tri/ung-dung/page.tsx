import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { getRegAppList } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/ung-dung — Ứng dụng đã đăng ký (SysManage/Common/GetRegAppList
 * + GetOrgTreeSelectJson).
 * Danh sách ứng dụng đã đăng ký trong hệ thống (dùng cho cổng chọn ứng dụng +
 * cấp token UALogin) qua BaseAPI POST api/system/GetRegAppList — cần JWT.
 * Cây tổ chức (GetOrgTreeSelectJson) qua BaseAPI OrgList — cũng cần JWT.
 * Trang probe LIVE GetRegAppList khi tải và hiển thị kết quả thật.
 */
export default async function RegAppsPage() {
  const operator = await requireOperator();
  const probe = await Promise.allSettled([getRegAppList()]);
  const appsRes = probe[0];
  const detail = appsRes.status === 'rejected' ? String(appsRes.reason) : `${appsRes.value.length} ứng dụng`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ứng dụng đã đăng ký</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các ứng dụng đã đăng ký trong hệ thống SSO (AppId + host + tên) — nguồn dữ liệu cho cổng
        chọn ứng dụng ở trang chủ và cho việc cấp địa chỉ UALogin (`Login/GetUALoginAddres`).
        Cây tổ chức dùng chung ở đây lấy qua `OrgList`, cũng đang chờ JWT.
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được danh sách ứng dụng đã đăng ký"
        endpoint="POST api/system/GetRegAppList (BaseAPI, cần JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
      <div className="mt-4" data-testid="apps-probe">
        <AppTable
          caption="Kết quả probe endpoint ứng dụng đã đăng ký"
          columns={[
            { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
            { key: 'endpoint', header: 'Endpoint', render: (r) => r.endpoint },
            { key: 'status', header: 'Trạng thái', render: (r) => r.status },
            { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
          ]}
          rows={[{ name: 'Ứng dụng đã đăng ký', endpoint: 'POST api/system/GetRegAppList', status: appsRes.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)', detail }]}
          emptyTitle="Không có kết quả probe"
        />
      </div>
      <p className="mt-4 text-sm text-slate-600">
        Trang chủ (cổng ứng dụng) vì vậy đang dùng danh sách portal theo cấu hình appsettings SSO
        .NET (AppAPIHost/AppAPIHostName) kèm probe trạng thái sống từng cổng — không phải danh sách
        đăng ký thật từ `GetRegAppList`.
      </p>
    </Shell>
  );
}
