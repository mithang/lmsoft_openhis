import { ErrorState } from '@his-next/ui-web';
import { friendlyErrorMessage } from '@his-next/i18n';
import { Shell } from '@/components/Shell';
import { getMenuList, getMenuListbyAppId } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { MenuAdminClient } from './MenuAdminClient';
import { MenuWriteClient } from './MenuWriteClient';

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
  const treeError = treeRes.status === 'rejected' ? friendlyErrorMessage(treeRes.reason, 'Không rõ lỗi') : null;
  const gridError = gridRes.status === 'rejected' ? friendlyErrorMessage(gridRes.reason, 'Không rõ lỗi') : null;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản trị menu hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cây menu đăng nhập chung + lưới menu theo vai trò + biểu mẫu thêm/sửa/xóa menu — dữ liệu thật từ hệ thống gốc. Đồng bộ menu ở trang Đồng bộ menu.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="menu-limits">
        Giới hạn thật: cây menu đăng nhập chung thiếu nhánh con “Quan ly he thong” (15 dòng) vì dịch vụ BaseAPI
        luôn loại nhóm này; lưới bên dưới chỉ là nhánh thường (người dùng hiện tại không phải quản trị cao nhất) — nhánh quản trị cao nhất chưa tái hiện được từ hệ thống gốc.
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
      <MenuWriteClient />
    </Shell>
  );
}
