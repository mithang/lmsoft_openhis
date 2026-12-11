import { AppTable } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { getMenuList } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/menu — Quản trị menu hệ thống (SysManage/SysModule/Index + Form).
 * Cây menu theo ứng dụng: SysModuleBaseController.GetTreeSelectJson /
 * GetBsTreeSelectJson / GetTreeGridJson / GetAppMenuTreeGridJson đọc
 * SysModule qua domain service SSO Web (ISysModuleDmnService) — BLOCKED-NO-API.
 * BaseAPI có endpoint tương đương (GetMenuListbyAppId / AddMenu) nhưng SSO Web
 * không gọi chúng; khi mở khóa cần nối 2 đường này (endpoint BaseAPI cần JWT).
 * Lưu/xóa menu: SubmitForm/DeleteForm → domain service (AddEntity/UpdateEntity/
 * DelEntity). Đồng bộ menu giữa các app: SubmitMenuSync chỉ có ở SSO Web,
 * chưa có endpoint API.
 * Trang probe LIVE GetMenuList khi tải và hiển thị kết quả thật.
 */
export default async function SysModulePage() {
  const operator = await requireOperator();
  const probe = await Promise.allSettled([getMenuList(operator)]);
  const menuRes = probe[0];
  const detail = menuRes.status === 'rejected' ? String(menuRes.reason) : `${menuRes.value.length} node`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị menu hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây menu + nút chức năng theo ứng dụng, đồng bộ menu giữa các portal. Trang gốc .NET có
        form thêm/sửa menu (`SysModule/Form`) và form đồng bộ (`SyncForm`).
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được cây menu"
        endpoint="POST api/system/GetMenuList + GetMenuListbyAppId (BaseAPI, cần JWT)"
        unlock="Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016)."
      />
      <div className="mt-4" data-testid="menu-probe">
        <AppTable
          caption="Kết quả probe endpoint menu"
          columns={[
            { key: 'name', header: 'Dữ liệu', render: (r) => r.name },
            { key: 'endpoint', header: 'Endpoint', render: (r) => r.endpoint },
            { key: 'status', header: 'Trạng thái', render: (r) => r.status },
            { key: 'detail', header: 'Chi tiết', render: (r) => r.detail },
          ]}
          rows={[{ name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', status: menuRes.status === 'fulfilled' ? 'Kết nối được' : 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)', detail }]}
          emptyTitle="Không có kết quả probe"
        />
      </div>
      <BlockedActionForm
        fields={[
          { name: 'menuName', label: 'Tên menu', placeholder: 'Tên hiển thị của menu' },
          { name: 'menuUrl', label: 'Đường dẫn (Url)', placeholder: '/Home/Index' },
          { name: 'menuAppId', label: 'Ứng dụng (AppId)', placeholder: 'His.SSO' },
        ]}
        submitLabel="Lưu menu"
        kind="BLOCKED-NO-API"
        endpoint="SysModule/SubmitForm → ISysModuleDmnService.AddEntity/UpdateEntity (domain service SSO Web 5208)"
        unlock="Cần thêm endpoint cho menu (BaseAPI có api/systemed/AddMenu nhưng SSO Web không gọi nó — cần nối hoặc thêm endpoint), hoặc giữ ở bản .NET."
        hint="Form thêm/sửa menu gốc (SysModule/Form) có đúng các trường trên; nút lưu ở portal mới chỉ hiện trạng thái chặn, không ghi giả."
      />
      <BlockedActionForm
        fields={[
          { name: 'fromAppId', label: 'Đồng bộ menu từ ứng dụng (fromAppId)', placeholder: 'MRQC' },
          { name: 'parentMenu', label: 'Menu cha đích', placeholder: 'Tên menu cha' },
        ]}
        submitLabel="Đồng bộ menu"
        kind="BLOCKED-NO-API"
        endpoint="SysModule/SubmitMenuSync (chỉ có ở SSO Web 5208, chưa có endpoint API)"
        unlock="Cần thêm endpoint đồng bộ menu, hoặc giữ chức năng này ở bản .NET."
      />
    </Shell>
  );
}
