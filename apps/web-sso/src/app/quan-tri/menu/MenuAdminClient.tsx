'use client';

import { useMemo, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { buildMenuTree, dedupeMenuNodes, filterMenuByKeyword, type MenuNode } from '@/lib/menu-admin';

/**
 * Client quản trị menu — 2 tab chỉ-đọc (dot-63 #85):
 * - Tab cây: menu SSO qua GetMenuListbyAppId (200 node / 27 root), thu gọn/mở
 *   rộng bằng <details>, tìm theo tên (lọc client-side trên list phẳng).
 * - Tab lưới: menu theo vai trò qua GetMenuList, đã dedupe 88 → 44 distinct,
 *   tìm theo keyword (tương đương Name.Contains phía SSO).
 * Chi tiết menu + lưu/xóa/đồng bộ vẫn chặn (xem page.tsx) — không link giả.
 */
export function MenuAdminClient({
  ssoNodes,
  roleNodesRaw,
}: {
  ssoNodes: MenuNode[];
  roleNodesRaw: MenuNode[];
}) {
  const [tab, setTab] = useState<'tree' | 'grid'>('tree');
  const [treeQuery, setTreeQuery] = useState('');
  const [gridQuery, setGridQuery] = useState('');

  const tree = useMemo(() => buildMenuTree(ssoNodes), [ssoNodes]);
  const byId = useMemo(() => new Map(ssoNodes.map((n) => [n.id, n])), [ssoNodes]);
  // Lưới role đọc Sys_Module của BaseDb — parentId trỏ tới node BaseDb, KHÔNG
  // phải node SSO, nên tra tên cha trong chính list role (không dùng map SSO).
  const roleById = useMemo(() => new Map(roleNodesRaw.map((n) => [n.id, n])), [roleNodesRaw]);
  const treeMatches = useMemo(
    () => filterMenuByKeyword(ssoNodes, treeQuery),
    [ssoNodes, treeQuery],
  );
  const gridRows = useMemo(() => {
    const distinct = dedupeMenuNodes(roleNodesRaw);
    return filterMenuByKeyword(distinct, gridQuery);
  }, [roleNodesRaw, gridQuery]);
  const gridDistinctTotal = useMemo(() => dedupeMenuNodes(roleNodesRaw).length, [roleNodesRaw]);

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chế độ xem menu">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tree'}
          data-testid="menu-tab-tree"
          onClick={() => setTab('tree')}
          className={`min-h-[44px] rounded-md border px-4 text-sm font-medium ${tab === 'tree' ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-800'}`}
        >
          Cây menu SSO ({ssoNodes.length} node)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'grid'}
          data-testid="menu-tab-grid"
          onClick={() => setTab('grid')}
          className={`min-h-[44px] rounded-md border px-4 text-sm font-medium ${tab === 'grid' ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-800'}`}
        >
          Lưới menu theo vai trò ({gridDistinctTotal} dòng)
        </button>
      </div>

      {tab === 'tree' ? (
        <div className="mt-4">
          <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
            Tìm menu theo tên
            <input
              data-testid="menu-tree-search"
              value={treeQuery}
              onChange={(e) => setTreeQuery(e.target.value)}
              placeholder="Ví dụ: Phan loai"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <p className="mt-2 text-sm text-slate-600" data-testid="menu-tree-count">
            {treeQuery.trim()
              ? `Tìm thấy ${treeMatches.length} / ${ssoNodes.length} node khớp “${treeQuery.trim()}”`
              : `${tree.roots.length} nhóm gốc, ${ssoNodes.length} node, ${tree.orphans.length} node mồ côi (cha không có trong danh sách trả về)`}
          </p>
          {treeQuery.trim() ? (
            <div className="mt-2" data-testid="menu-tree-results">
              <AppTable
                caption="Kết quả tìm menu SSO"
                columns={[
                  { key: 'name', header: 'Tên menu', render: (r) => r.name },
                  { key: 'parent', header: 'Menu cha', render: (r) => byId.get(r.parentId ?? '')?.name ?? '—' },
                  { key: 'url', header: 'Đường dẫn', render: (r) => r.urlAddress ?? '—' },
                  { key: 'target', header: 'Target', render: (r) => r.target ?? '—' },
                ]}
                rows={treeMatches}
                getRowKey={(r) => r.id}
                emptyTitle="Không tìm thấy menu nào"
                emptyDescription="Thử từ khóa khác — tìm theo tên menu, không phân biệt hoa/thường."
              />
            </div>
          ) : (
            <ul className="mt-2 space-y-1" data-testid="menu-tree">
              {tree.roots.map((root) => (
                <li key={root.id} className="rounded-md border border-slate-200 bg-white px-3 py-2">
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-slate-900">
                      {root.name}
                      <span className="ml-2 font-normal text-slate-500">
                        ({root.children.length} menu con{root.urlAddress ? ` — ${root.urlAddress}` : ''})
                      </span>
                    </summary>
                    {root.children.length > 0 ? (
                      <ul className="ml-4 mt-2 space-y-1 border-l border-slate-200 pl-3">
                        {root.children.map((child) => (
                          <li key={child.id} className="text-sm text-slate-800">
                            <details>
                              <summary className="cursor-pointer">
                                {child.name}
                                <span className="ml-2 text-slate-500">
                                  ({child.children.length} con{child.urlAddress ? ` — ${child.urlAddress}` : ''})
                                </span>
                              </summary>
                              {child.children.length > 0 ? (
                                <ul className="ml-4 mt-1 space-y-1 border-l border-slate-200 pl-3">
                                  {child.children.map((g) => (
                                    <li key={g.id} className="text-slate-700">
                                      {g.name}
                                      {g.urlAddress ? <span className="ml-2 text-slate-500">{g.urlAddress}</span> : null}
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                            </details>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </details>
                </li>
              ))}
            </ul>
          )}
          {tree.orphans.length > 0 && !treeQuery.trim() ? (
            <p className="mt-3 text-sm text-slate-600" data-testid="menu-orphans">
              {tree.orphans.length} node mồ côi (parentId trỏ tới node không có trong 200 node trả về —
              cha nằm ngoài phạm vi ValidLimit / exclusion) không gắn vào cây trên; tìm theo tên để thấy
              chúng. Ví dụ: {tree.orphans.slice(0, 3).map((o) => o.name).join(', ')}.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="mt-4">
          <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
            Tìm menu theo tên (keyword)
            <input
              data-testid="menu-grid-search"
              value={gridQuery}
              onChange={(e) => setGridQuery(e.target.value)}
              placeholder="Ví dụ: thuoc"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <p className="mt-2 text-sm text-slate-600" data-testid="menu-grid-count">
            Hiển thị {gridRows.length} / {gridDistinctTotal} dòng distinct
            {gridQuery.trim() ? ` khớp từ khóa “${gridQuery.trim()}”` : ''} (BaseAPI trả {roleNodesRaw.length} node
            thô, trùng đúng 2× — đã dedupe theo id)
          </p>
          <div className="mt-2" data-testid="menu-grid-table">
            <AppTable
              caption="Lưới menu theo vai trò (nhánh non-root)"
              columns={[
                { key: 'name', header: 'Tên menu', render: (r) => r.name },
                { key: 'parent', header: 'Menu cha', render: (r) => roleById.get(r.parentId ?? '')?.name ?? (r.parentId ? r.parentId : '—') },
                { key: 'url', header: 'Đường dẫn', render: (r) => r.urlAddress ?? '—' },
                { key: 'target', header: 'Target', render: (r) => r.target ?? '—' },
                { key: 'zt', header: 'Trạng thái', render: (r) => (r.zt === '1' ? 'Đang dùng' : r.zt ?? '—') },
              ]}
              rows={gridRows}
              getRowKey={(r) => r.id}
              emptyTitle="Không tìm thấy menu nào"
              emptyDescription="Thử từ khóa khác — tìm theo tên menu, không phân biệt hoa/thường."
            />
          </div>
        </div>
      )}
    </div>
  );
}
