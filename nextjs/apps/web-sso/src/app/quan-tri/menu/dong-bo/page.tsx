import { friendlyErrorMessage } from '@his-next/i18n';
import { ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { getMenuList, getMenuListbyAppId, getRegAppList, type RegApp } from '@/lib/baseapi';
import { joinMenuSync, type MenuSyncRow } from '@/lib/menu-admin';
import { requireOperator } from '@/lib/require-operator';
import { MenuSyncClient } from './MenuSyncClient';

export const dynamic = 'force-dynamic';

/**
 * /quan-tri/menu/dong-bo — Đồng bộ menu giữa các app
 * (SysManage/SysModule/GetAppMenuTreeGridJson). ĐÃ MỞ KHÓA ở dot-63 (#85,
 * mục 3) — chỉ đọc, dữ liệu thật qua BaseAPI bằng JWT theo user thật.
 *
 * Không có endpoint lưới riêng: BFF gọi 2 nguồn rồi GroupJoin theo
 * `{Name, UrlAddress}` như code SSO — `GetMenuListbyAppId` theo app +
 * `GetMenuList` theo role. Mặc định app CIS (đã probe-verified): 69 dòng,
 * IsSync=false toàn bộ (sync=0, nonsync=69); chọn app khác trong danh sách
 * đã đăng ký qua GetRegAppList, hiện đúng số liệu từng app, không hardcode 69.
 * Caveat: join theo tên+URL nên tên trùng / URL đổi làm lệch cờ sync — hiển
 * thị đúng cờ tính được, không suy thêm.
 *
 * Trang mới dot-63 — cần parent thêm mục nav vào Shell.tsx lúc merge (không
 * chạm Shell trong vòng này).
 */
export default async function MenuSyncPage() {
  const operator = await requireOperator();
  let apps: RegApp[] = [];
  let loadError: string | null = null;
  let initialRows: MenuSyncRow[] = [];
  let syncCount = 0;
  let nonsyncCount = 0;
  try {
    apps = await getRegAppList(operator);
    const [appNodes, roleNodes] = await Promise.all([
      getMenuListbyAppId(operator, 'CIS'),
      getMenuList(operator),
    ]);
    const joined = joinMenuSync(appNodes, roleNodes);
    initialRows = joined;
    syncCount = joined.filter((r) => r.isSync).length;
    nonsyncCount = joined.length - syncCount;
  } catch (e) {
    loadError = friendlyErrorMessage(e, 'Không tải được lưới đồng bộ menu');
  }
  const hasCis = apps.some((a) => a.appId === 'CIS');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đồng bộ menu giữa các ứng dụng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Lưới menu của một ứng dụng kèm cờ đã đồng bộ sang lưới menu theo vai trò hay chưa, và ghi
        đồng bộ (`SubmitMenuSync`) các menu đã chọn — dữ liệu thật từ hệ thống gốc.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Cách tính cờ đồng bộ: máy chủ ghép 2 nguồn theo cặp tên menu + đường dẫn (như mã nguồn gốc).
        Tên trùng hoặc URL đổi sẽ làm lệch cờ — trang hiển thị đúng cờ tính được, không suy thêm.
      </p>
      {loadError || !hasCis ? (
        <div className="mt-4" data-testid="sync-error">
          <ErrorState
            title="Không tải được lưới đồng bộ menu"
            description={loadError ?? 'Danh sách ứng dụng đã đăng ký không có CIS — không chọn được ứng dụng mặc định đã kiểm tra trực tiếp.'}
          />
        </div>
      ) : (
        <MenuSyncClient
          apps={apps}
          initialAppId="CIS"
          initialRows={initialRows}
          initialSyncCount={syncCount}
          initialNonsyncCount={nonsyncCount}
        />
      )}
    </Shell>
  );
}
