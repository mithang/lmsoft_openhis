'use client';

import type { TreeNode } from '@/lib/sso-admin-shared';

/**
 * Cây checkbox đệ quy (dot-142) — render cây phẳng parentId của gốc .NET
 * (TreeViewModel) bằng <details>, checkbox chỉ ở node showcheck.
 */
export function CheckTree({
  nodes,
  checked,
  onToggle,
  testId,
}: {
  nodes: TreeNode[];
  checked: Set<string>;
  onToggle: (node: TreeNode, next: boolean) => void;
  testId: string;
}) {
  return (
    <ul className="space-y-1" data-testid={testId}>
      {nodes.map((n) => (
        <li key={n.id} className="text-sm text-slate-800">
          {n.children.length > 0 ? (
            <details open={n.isexpand}>
              <summary className="flex min-h-[32px] cursor-pointer items-center gap-2">
                {n.showcheck ? (
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    data-testid={`${testId}-check-${n.id}`}
                    checked={checked.has(n.id)}
                    onChange={(e) => onToggle(n, e.target.checked)}
                    aria-label={n.text}
                  />
                ) : null}
                <span>{n.text}{n.code ? ` (${n.code})` : ''}</span>
              </summary>
              <div className="ml-6 border-l border-slate-200 pl-3">
                <CheckTree nodes={n.children} checked={checked} onToggle={onToggle} testId={testId} />
              </div>
            </details>
          ) : (
            <label className="flex min-h-[32px] items-center gap-2">
              {n.showcheck ? (
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  data-testid={`${testId}-check-${n.id}`}
                  checked={checked.has(n.id)}
                  onChange={(e) => onToggle(n, e.target.checked)}
                />
              ) : null}
              <span>{n.text}{n.code ? ` (${n.code})` : ''}</span>
            </label>
          )}
        </li>
      ))}
    </ul>
  );
}
