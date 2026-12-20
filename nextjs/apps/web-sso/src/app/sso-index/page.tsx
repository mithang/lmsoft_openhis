import Link from 'next/link';
import { friendlyErrorMessage } from '@his-next/i18n';
import { AppTable, ErrorState } from '@his-next/ui-web';
import { Shell } from '@/components/Shell';
import { getMenuList, getRegAppList, type RegApp } from '@/lib/baseapi';
import { buildMenuTree, dedupeMenuNodes, type MenuTreeNode } from '@/lib/menu-admin';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sso-index — Giao diện cổng SSO (Home/SSOIndex .NET), dot-162 nối thật:
 * menu theo vai trò server-render qua BaseAPI GetMenuList (JWT user thật,
 * dedupe theo id — demo trùng 2×) + danh sách ứng dụng đã đăng ký
 * GetRegAppList kèm link mở ứng dụng. Gốc 2 shell hợp nhất vào cổng chính
 * ở `/`; trang này giữ đối chiếu route với dữ liệu thật, không shell rỗng.
 */

function MenuTreeList({ nodes, depth = 0 }: { nodes: MenuTreeNode[]; depth?: number }) {
  return (
    <ul className={depth === 0 ? 'mt-2' : 'ml-5 border-l border-slate-200 pl-3'}>
      {nodes.map((n) => (
        <li key={n.id} className="py-1" data-testid="sso-index-menu-item">
          <span className={depth === 0 ? 'font-semibold text-slate-900' : 'text-slate-800'}>
            {n.name}
          </span>
          {n.urlAddress ? <span className="ml-2 text-xs text-slate-500">{n.urlAddress}</span> : null}
          {n.children.length > 0 ? <MenuTreeList nodes={n.children} depth={depth + 1} /> : null}
        </li>
      ))}
    </ul>
  );
}

function appHref(app: RegApp): string | null {
  const raw = (app.host || app.domain || '').trim();
  return /^https?:\/\//i.test(raw) ? raw : null;
}

export default async function SsoIndexPage() {
  const operator = await requireOperator();
  const [menuRes, appsRes] = await Promise.allSettled([
    getMenuList(operator),
    getRegAppList(operator),
  ]);
  const nodes = menuRes.status === 'fulfilled' ? dedupeMenuNodes(menuRes.value) : [];
  const tree = buildMenuTree(nodes);
  const menuError = menuRes.status === 'rejected' ? friendlyErrorMessage(menuRes.reason, 'Không rõ lỗi') : null;
  const apps = appsRes.status === 'fulfilled' ? appsRes.value : [];
  const appsError = appsRes.status === 'rejected' ? friendlyErrorMessage(appsRes.reason, 'Không rõ lỗi') : null;

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cổng SSO (giao diện cũ)</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bản gốc có 2 khung cổng đăng nhập chung cùng nội dung điều hướng.
        Ở cổng mới, 2 khung hợp nhất thành cổng ứng dụng ở trang chủ; trang này hiển thị
        menu hệ thống theo vai trò và ứng dụng đã đăng ký để đối chiếu route gốc.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link prefetch={false} href="/" className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">
          Về cổng ứng dụng
        </Link>
        <Link prefetch={false} href="/quan-tri/menu" className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100">
          Quản trị menu
        </Link>
        <Link prefetch={false} href="/quan-tri/ung-dung" className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100">
          Quản trị ứng dụng
        </Link>
      </div>

      <section aria-label="Menu theo vai trò" className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">Menu theo vai trò</h2>
        {menuError ? (
          <div className="mt-3" data-testid="sso-index-menu-error">
            <ErrorState title="Không tải được menu theo vai trò" description={menuError} />
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-600" data-testid="sso-index-menu-count">
              Tổng số: {nodes.length} mục menu (đã loại trùng)
            </p>
            <div data-testid="sso-index-menu">
              <MenuTreeList nodes={tree.roots} />
              {tree.orphans.length > 0 ? (
                <>
                  <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-slate-500">
                    Mục chưa xếp nhóm — thiếu nhóm cha trong dữ liệu trả về ({tree.orphans.length})
                  </h3>
                  <ul className="mt-1">
                    {tree.orphans.map((n) => (
                      <li key={n.id} className="py-1 text-slate-800" data-testid="sso-index-menu-item">
                        {n.name}
                        {n.urlAddress ? <span className="ml-2 text-xs text-slate-500">{n.urlAddress}</span> : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </>
        )}
      </section>

      <section aria-label="Ứng dụng đã đăng ký" className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">Ứng dụng đã đăng ký</h2>
        {appsError ? (
          <div className="mt-3" data-testid="sso-index-apps-error">
            <ErrorState title="Không tải được danh sách ứng dụng" description={appsError} />
          </div>
        ) : (
          <>
            <p className="mb-2 mt-1 text-sm text-slate-600" data-testid="sso-index-apps-count">
              Tổng số: {apps.length} ứng dụng đang hoạt động
            </p>
            <div data-testid="sso-index-apps">
              <AppTable
                caption="Ứng dụng đã đăng ký"
                columns={[
                  { key: 'appName', header: 'Ứng dụng', render: (r: RegApp) => r.appName || r.appId },
                  { key: 'appId', header: 'Mã ứng dụng', render: (r: RegApp) => r.appId },
                  {
                    key: 'link',
                    header: 'Liên kết',
                    render: (r: RegApp) => {
                      const href = appHref(r);
                      return href ? (
                        <a href={href} target="_blank" rel="noreferrer" className="font-medium text-teal-800 underline">
                          Mở ứng dụng
                        </a>
                      ) : (
                        r.host || r.domain || '—'
                      );
                    },
                  },
                ]}
                rows={apps}
                getRowKey={(r: RegApp) => r.authId || r.appId}
                emptyTitle="Chưa có ứng dụng nào"
                emptyDescription="Danh sách ứng dụng đã đăng ký hiện đang trống."
              />
            </div>
          </>
        )}
      </section>
    </Shell>
  );
}
