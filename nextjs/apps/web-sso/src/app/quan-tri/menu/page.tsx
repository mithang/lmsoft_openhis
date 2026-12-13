import { ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { getMenuList, getMenuListbyAppId } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { MenuAdminClient } from './MenuAdminClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/menu — Quản trị menu hệ thống (SysManage/SysModule/Index + Form).
 * ĐÃ MỞ KHÓA ở dot-63 (#85) — chỉ đọc, dữ liệu thật qua BaseAPI bằng JWT
 * theo user thật:
 * - Mục 1/2 (cây menu SSO): `GetMenuListbyAppId` MenuAppId=His.SSO → 200 node
 *   / 27 root. Giới hạn thật: service luôn loại subtree "Quan ly he thong"
 *   (15 dòng: node id 1 + 14 con) — qua BaseAPI không tắt được exclusion.
 * - Mục 4 (lưới menu theo vai trò, nhánh non-root): `GetMenuList` → 88 node
 *   thô, dedupe theo id → 44 distinct, 6 root distinct. Nhánh root (IsRoot)
 *   không có user để probe nên trang chỉ hiện nhánh non-root; đường tương
 *   đương 201 node vẫn thiếu 15 dòng subtree hệ thống (xem probe dot-63).
 * - Mục 5 (chi tiết menu) DỪNG — xem panel chặn bên dưới: `GetMenubyId` chỉ
 *   đọc BaseDb, menu SSO ở UnionDb → 40004.
 * - Ghi (c): lưu/xóa/đồng bộ — giữ form chặn thật, không nút giả, không ghi giả.
 */
export default async function SysModulePage() {
  const operator = await requireOperator();
  const [treeRes, gridRes] = await Promise.allSettled([
    getMenuListbyAppId(operator, 'His.SSO'),
    getMenuList(operator),
  ]);
  const treeError = treeRes.status === 'rejected' ? String(treeRes.reason) : null;
  const gridError = gridRes.status === 'rejected' ? String(gridRes.reason) : null;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị menu hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây menu SSO + lưới menu theo vai trò — dữ liệu thật qua BaseAPI (chỉ đọc). Trang gốc .NET
        có form thêm/sửa menu (`SysModule/Form`) và form đồng bộ (`SyncForm`); các thao tác ghi vẫn
        chặn (xem cuối trang).
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="menu-limits">
        Giới hạn thật: cây menu SSO thiếu subtree “Quan ly he thong” (15 dòng) vì service BaseAPI
        luôn loại nhóm này; lưới bên dưới chỉ là nhánh non-root (người dùng hiện tại không phải
        root) — nhánh root chưa tái hiện được qua BaseAPI.
      </p>
      {treeError || gridError ? (
        <div className="mt-4" data-testid="menu-error">
          <ErrorState
            title="Không tải được menu"
            description={[treeError, gridError].filter(Boolean).join(' | ')}
          />
        </div>
      ) : (
        <MenuAdminClient
          ssoNodes={treeRes.status === 'fulfilled' ? treeRes.value : []}
          roleNodesRaw={gridRes.status === 'fulfilled' ? gridRes.value : []}
        />
      )}
      <div className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Chi tiết menu — chưa làm được</h2>
        <BlockedPanel
          kind="BLOCKED-NO-API"
          title="Chưa xem được chi tiết menu SSO"
          endpoint="POST api/Systemed/GetMenubyId (BaseAPI) — chỉ đọc BaseDb"
          unlock="Cần endpoint mới đọc menu theo UnionDb (menu SSO nằm ở UnionDb, còn GetMenubyId chỉ tìm trong BaseDb) hoặc chấp nhận không làm chi tiết menu portal. Probe dot-63: Id menu SSO deded96c-… → 40004 “Không tìm thấy menu liên quan”; Id BaseDb 1/2 thì tìm được nhưng đó là menu hệ thống, không phải menu portal."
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
