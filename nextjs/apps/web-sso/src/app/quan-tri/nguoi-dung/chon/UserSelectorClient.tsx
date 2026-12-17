'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useMemo, useState } from 'react';
import { CheckTree } from '@/components/CheckTree';
import { btnGhostCls, ssoAdmin } from '@/lib/sso-admin-client';
import { buildTree, normalizeTreeNode, type TreeNode } from '@/lib/sso-admin-shared';

/**
 * Chọn người dùng (SysManage/User/Selector) — dot-142: cây tổ chức + khoa +
 * người dùng thật qua GetSysUserSelectorTree (logic gốc), chọn nhiều người.
 */
export function UserSelectorClient() {
  const [flat, setFlat] = useState<Array<Omit<TreeNode, 'children'>>>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ssoAdmin<unknown[]>('GetSysUserSelectorTree', {})
      .then((raw) => setFlat((raw ?? []).map(normalizeTreeNode)))
      .catch((e) => setError(friendlyErrorMessage(e, 'Không tải được cây người dùng')))
      .finally(() => setLoading(false));
  }, []);

  const tree = useMemo(() => buildTree(flat), [flat]);
  const selected = flat.filter((n) => n.showcheck && checked.has(n.id));

  return (
    <div className="mt-4">
      {error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="selector-error">{error}</p> : null}
      <p className="text-sm text-slate-600" data-testid="selector-count">
        {loading ? 'Đang tải cây tổ chức / khoa / người dùng…' : `${flat.length} nút, đã chọn ${selected.length} người dùng`}
      </p>
      <div className="mt-3 max-h-[560px] overflow-auto rounded-md border border-slate-200 bg-white p-3">
        {flat.length > 0 ? (
          <CheckTree
            nodes={tree}
            checked={checked}
            testId="user-selector-tree"
            onToggle={(node, next) => {
              const s = new Set(checked);
              if (next) s.add(node.id); else s.delete(node.id);
              setChecked(s);
            }}
          />
        ) : (
          <p className="text-sm text-slate-600">{loading ? 'Đang tải…' : 'Cây rỗng với dữ liệu tổ chức hiện tại.'}</p>
        )}
      </div>
      {selected.length > 0 ? (
        <div className="mt-4" data-testid="selector-selected">
          <h2 className="text-base font-semibold text-slate-900">Người dùng đã chọn</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-800">
            {selected.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-2">
                <span>{n.text}{n.code ? ` (${n.code})` : ''}</span>
                <button type="button" className={btnGhostCls} onClick={() => {
                  const s = new Set(checked); s.delete(n.id); setChecked(s);
                }}>Bỏ chọn</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
