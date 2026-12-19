import { friendlyErrorMessage } from '@his-next/i18n';
import { AppTable, ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { getMenuList } from '@/lib/baseapi';
import { normalizeMenuNode, type MenuNode } from '@/lib/menu';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** Cổng SSO Next.js — nơi CRUD menu/module thật (env, mặc định staging 3520). */
const SSO_NEXT_URL = (process.env.NEXT_PUBLIC_SSO_NEXT_URL ?? 'http://127.0.0.1:3520').replace(/\/$/, '');
const SSO_MENU_CRUD_URL = `${SSO_NEXT_URL}/quan-tri/menu`;

/**
 * /module — Mô-đun hệ thống EMR (dot-162): menu thật server-render qua
 * BaseAPI GetMenuList (JWT dịch vụ His.NextJS, dot-160), dedupe theo id.
 * Gốc .NET SysModule chỉ là stub trỏ sang SSO — thêm/sửa/xóa module làm ở
 * cổng SSO (link dưới), trang này chỉ đọc.
 */
export default async function ModulePage() {
  const operator = await requireOperator();
  const nodes: MenuNode[] = [];
  let error: string | null = null;
  try {
    const raw = await getMenuList(operator);
    const seen = new Set<string>();
    for (const n of raw.map(normalizeMenuNode)) {
      if (!seen.has(n.id)) { seen.add(n.id); nodes.push(n); }
    }
  } catch (e) {
    error = friendlyErrorMessage(e, 'Không tải được menu hệ thống');
  }
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mô-đun hệ thống</h1>
      <p className="mt-1 text-sm text-slate-600">
        Menu/mô-đun thật theo vai trò của người dùng đang đăng nhập (từ hệ thống gốc).
        Tên mục giữ nguyên dữ liệu gốc. Thêm/sửa/xóa mô-đun và gán quyền làm ở cổng SSO:{' '}
        <a href={SSO_MENU_CRUD_URL} className="font-medium text-teal-800 underline" target="_blank" rel="noreferrer">
          Quản trị menu trên cổng SSO
        </a>
        .
      </p>
      {error ? (
        <div className="mt-4" data-testid="module-error">
          <ErrorState title="Không tải được menu hệ thống" description={error} />
        </div>
      ) : (
        <>
          <p className="mb-2 mt-4 text-sm text-slate-600" data-testid="module-count">
            Tổng số: {nodes.length} mục menu/mô-đun
          </p>
          <div data-testid="module-table">
            <AppTable
              caption="Menu/mô-đun hệ thống"
              columns={[
                { key: 'name', header: 'Tên mục', render: (r: MenuNode) => r.name },
                { key: 'code', header: 'Mã', render: (r: MenuNode) => r.code ?? '—' },
                // dot-1369: bỏ cột Ứng dụng (AppId mã kỹ thuật, denylist dot-1344/1356);
                // appId vẫn giữ trong MenuNode schema/payload, chỉ không hiển thị.
                { key: 'url', header: 'Đường dẫn gốc', render: (r: MenuNode) => r.urlAddress ?? '—' },
                { key: 'zt', header: 'Trạng thái', render: (r: MenuNode) => (r.zt === '1' ? 'Đang hoạt động' : r.zt ?? '—') },
              ]}
              rows={nodes}
              getRowKey={(r: MenuNode) => r.id}
              emptyTitle="Chưa có mục menu nào"
              emptyDescription="Menu theo vai trò hiện đang trống."
            />
          </div>
        </>
      )}
    </Shell>
  );
}
