'use client';

import { useCallback, useId, useMemo, useState } from 'react';
import {
  flattenPermissionTree,
  togglePermission,
  type PermissionNode,
} from '@/lib/role-permission';

/**
 * dot-2414: cây quyền checkbox dùng chung cho form vai trò (bước 2
 * "Quyền chức năng" như #permissionTree gốc) và trang phân quyền.
 * Tích cha tích cả con cháu, tích con tự tích tổ tiên (togglePermission
 * trong lib/role-permission); nút cha tích một phần hiện trạng thái
 * indeterminate. Thu/mở nhánh chỉ là hiển thị, không đổi tập đã chọn.
 */
export function PermissionTree({
  nodes,
  checked,
  onChange,
  disabled = false,
  readOnly = false,
}: {
  nodes: PermissionNode[];
  checked: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  /** dot-2856 (review154 A436): cây ở Role/Details chỉ-đọc —
   * hint/cursor không hướng dẫn tích như form sửa; caller vẫn
   * truyền disabled để checkbox không đổi được. */
  readOnly?: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  // dot-2731 (review133 X-21): id dòng duy nhất theo instance để
  // nút nhánh aria-controls tới dòng con cháu (cây phẳng, con cháu
  // là sibling); chỉ số phẳng thay node.id thô (có thể chứa ký tự
  // không hợp lệ trong IDREF).
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rowId = useCallback(
    (index: number) => `permission-tree-${uid}-row-${index}`,
    [uid],
  );
  const flat = useMemo(() => flattenPermissionTree(nodes), [nodes]);
  const checkedSet = useMemo(() => new Set(checked), [checked]);

  // Nút cha tích một phần: có con cháu đã tích nhưng chưa tích hết.
  const partial = useMemo(() => {
    const children = new Map<string, string[]>();
    for (const n of nodes) {
      if (!n.parentId) continue;
      const list = children.get(n.parentId) ?? [];
      list.push(n.id);
      children.set(n.parentId, list);
    }
    const result = new Set<string>();
    for (const n of nodes) {
      const kids = children.get(n.id) ?? [];
      if (kids.length === 0) continue;
      let anyChecked = false;
      let allChecked = true;
      const stack = [...kids];
      const seen = new Set<string>();
      while (stack.length > 0) {
        const cur = stack.pop() as string;
        if (seen.has(cur)) continue;
        seen.add(cur);
        if (checkedSet.has(cur)) anyChecked = true;
        else allChecked = false;
        for (const kid of children.get(cur) ?? []) stack.push(kid);
      }
      if (anyChecked && !allChecked) result.add(n.id);
    }
    return result;
  }, [nodes, checkedSet]);

  const flatIndex = useMemo(
    () => new Map(flat.map((n, i) => [n.id, i])),
    [flat],
  );
  // dot-2731: đích aria-controls của nút nhánh = id mọi dòng con
  // cháu; thu nhánh thì con cháu unmount nên caller chỉ khai
  // controls khi đang mở, IDREF không treo.
  const descendantRowIds = useMemo(() => {
    const children = new Map<string, string[]>();
    for (const n of nodes) {
      if (!n.parentId) continue;
      const list = children.get(n.parentId) ?? [];
      list.push(n.id);
      children.set(n.parentId, list);
    }
    const result = new Map<string, string>();
    for (const n of nodes) {
      const kids = children.get(n.id) ?? [];
      if (kids.length === 0) continue;
      const ids: string[] = [];
      const stack = [...kids];
      const seen = new Set<string>();
      while (stack.length > 0) {
        const cur = stack.pop() as string;
        if (seen.has(cur)) continue;
        seen.add(cur);
        const idx = flatIndex.get(cur);
        if (idx !== undefined) ids.push(rowId(idx));
        for (const kid of children.get(cur) ?? []) stack.push(kid);
      }
      if (ids.length > 0) result.set(n.id, ids.join(' '));
    }
    return result;
  }, [nodes, flatIndex, rowId]);

  const visible = useMemo(() => {
    if (collapsed.size === 0) return flat;
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return flat.filter((n) => {
      let parentId = n.parentId;
      const guard = new Set<string>();
      while (parentId && byId.has(parentId) && !guard.has(parentId)) {
        if (collapsed.has(parentId)) return false;
        guard.add(parentId);
        parentId = byId.get(parentId)?.parentId ?? '';
      }
      return true;
    });
  }, [flat, nodes, collapsed]);

  if (nodes.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Tổ chức hiện tại chưa có menu hiệu lực nào để gán quyền.
      </p>
    );
  }

  return (
    <div>
      <p className="mb-2 text-sm text-slate-600">
        <span aria-live="polite">
          Đã chọn {checked.length}/{nodes.length} quyền.
        </span>{' '}
        {readOnly
          ? 'Cây quyền chỉ-đọc — các quyền đã gán cho vai trò này.'
          : 'Tích menu cha sẽ tích cả menu con; tích menu con tự tích menu cha.'}
      </p>
      <div tabIndex={0} role="region" aria-label="Cây quyền chức năng (cuộn dọc)" className="max-h-[480px] overflow-y-auto rounded-md border border-slate-200 p-2">
        {visible.map((node) => {
          const isChecked = checkedSet.has(node.id);
          const isPartial = partial.has(node.id);
          const isCollapsed = collapsed.has(node.id);
          return (
            <div
              key={node.id}
              id={rowId(flatIndex.get(node.id) ?? 0)}
              className="flex min-h-[36px] items-center gap-1 rounded px-1 py-1 text-sm text-slate-800 hover:bg-slate-100"
              style={{ paddingLeft: `${node.depth * 24 + 4}px` }}
            >
              {node.hasChildren ? (
                <button
                  type="button"
                  aria-label={isCollapsed ? `Mở nhánh ${node.text}` : `Thu nhánh ${node.text}`}
                  aria-expanded={!isCollapsed}
                  aria-controls={
                    !isCollapsed ? descendantRowIds.get(node.id) : undefined
                  }
                  onClick={() =>
                    setCollapsed((prev) => {
                      const next = new Set(prev);
                      if (next.has(node.id)) next.delete(node.id);
                      else next.add(node.id);
                      return next;
                    })
                  }
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-200"
                >
                  <span aria-hidden="true">{isCollapsed ? '▸' : '▾'}</span>
                </button>
              ) : (
                <span className="w-6 shrink-0" aria-hidden="true" />
              )}
              <label className={`flex min-w-0 flex-1 items-center gap-2 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={disabled}
                  ref={(el) => {
                    if (el) el.indeterminate = isPartial && !isChecked;
                  }}
                  onChange={(e) =>
                    onChange(togglePermission(nodes, checked, node.id, e.target.checked))
                  }
                  className="h-6 w-6 shrink-0"
                />
                <span className="min-w-0 break-words">
                  <span className="sr-only">Cấp {node.depth + 1}: </span>
                  {node.text}
                  {node.value ? <span className="text-slate-500"> ({node.value})</span> : null}
                </span>
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
