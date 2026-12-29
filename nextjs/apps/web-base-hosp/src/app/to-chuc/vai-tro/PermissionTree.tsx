'use client';

import { useCallback, useId, useMemo, useState, type KeyboardEvent } from 'react';
import { ToChucState } from '../ToChucPremium';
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

/**
 * dot-2916 (review162 slice3 X-21): hành động phím cho cây quyền
 * theo APG tree pattern, tính trên dòng ĐANG HIỆN (sau thu nhánh).
 * Trước đây cây chỉ đi bằng Tab qua từng nút thu nhánh + từng
 * checkbox (menu hàng trăm nút). Down/Up/Home/End di chuyển focus
 * giữa các dòng; Right mở nhánh đang thu hoặc tới con đầu tiên;
 * Left thu nhánh đang mở hoặc về cha gần nhất; lá/gốc và phím
 * khác trả null để không cướp phím (cuộn trang, Space tích
 * checkbox, phím tắt trình duyệt). index=-1 là focus đang ở vùng
 * cuộn chưa vào dòng: Down/Home vào dòng đầu, End dòng cuối.
 * Giữ nguyên ngữ nghĩa checkbox + Tab order + tích cha/con —
 * không giả role=tree/treeitem cho danh sách checkbox.
 */
export type PermissionTreeKeyAction =
  | { type: 'focus'; index: number }
  | { type: 'expand'; id: string }
  | { type: 'collapse'; id: string };

export function permissionTreeKeyAction(
  visible: { id: string; depth: number; hasChildren: boolean }[],
  collapsed: ReadonlySet<string>,
  index: number,
  key: string,
): PermissionTreeKeyAction | null {
  if (visible.length === 0) return null;
  if (index < 0) {
    if (key === 'ArrowDown' || key === 'Home') return { type: 'focus', index: 0 };
    if (key === 'End') return { type: 'focus', index: visible.length - 1 };
    return null;
  }
  const node = visible[index];
  if (!node) return null;
  switch (key) {
    case 'ArrowDown':
      return { type: 'focus', index: Math.min(visible.length - 1, index + 1) };
    case 'ArrowUp':
      return { type: 'focus', index: Math.max(0, index - 1) };
    case 'Home':
      return { type: 'focus', index: 0 };
    case 'End':
      return { type: 'focus', index: visible.length - 1 };
    case 'ArrowRight':
      if (!node.hasChildren) return null;
      if (collapsed.has(node.id)) return { type: 'expand', id: node.id };
      return index + 1 < visible.length && visible[index + 1].depth > node.depth
        ? { type: 'focus', index: index + 1 }
        : null;
    case 'ArrowLeft': {
      if (node.hasChildren && !collapsed.has(node.id)) {
        return { type: 'collapse', id: node.id };
      }
      for (let j = index - 1; j >= 0; j -= 1) {
        if (visible[j].depth < node.depth) return { type: 'focus', index: j };
      }
      return null;
    }
    default:
      return null;
  }
}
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

  // dot-2916: Arrow/Home/End trên vùng cây (permissionTreeKeyAction).
  // Focus đích là checkbox của dòng (điều khiển chính); cây chỉ-đọc
  // checkbox disabled thì rơi về nút thu/mở nhánh cùng dòng, dòng
  // lá chỉ-đọc không có đích thì giữ nguyên focus. Mở/thu nhánh
  // giữ focus tại dòng hiện tại như APG.
  const onTreeKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (
      !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)
    ) {
      return;
    }
    const active = document.activeElement as HTMLElement | null;
    const rowEl = active?.closest<HTMLElement>('[data-permission-row]');
    const index = rowEl ? Number(rowEl.dataset.permissionRow) : -1;
    const action = permissionTreeKeyAction(visible, collapsed, index, e.key);
    if (!action) return;
    e.preventDefault();
    if (action.type === 'expand' || action.type === 'collapse') {
      setCollapsed((prev) => {
        const next = new Set(prev);
        if (action.type === 'expand') next.delete(action.id);
        else next.add(action.id);
        return next;
      });
      return;
    }
    const targetRow = e.currentTarget.querySelector<HTMLElement>(
      `[data-permission-row="${action.index}"]`,
    );
    const check = targetRow?.querySelector<HTMLInputElement>('[data-permission-check]');
    if (check && !check.disabled) {
      check.focus();
      return;
    }
    targetRow
      ?.querySelector<HTMLButtonElement>('[data-permission-toggle]')
      ?.focus();
  };

  if (nodes.length === 0) {
    return (
      <ToChucState kind="empty">
        Tổ chức hiện tại chưa có menu hiệu lực nào để gán quyền.
      </ToChucState>
    );
  }

  return (
    <div>
      <p className="mb-3 rounded-2xl border border-[#C7DFEE] border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-sm">
        <span aria-live="polite" className="his-table-count mr-2 font-bold text-[#062F49]">
          Đã chọn {checked.length}/{nodes.length} quyền.
        </span>{' '}
        {readOnly
          ? 'Cây quyền chỉ-đọc — các quyền đã gán cho vai trò này.'
          : 'Tích menu cha sẽ tích cả menu con; tích menu con tự tích menu cha.'}{' '}
        Dùng phím mũi tên lên/xuống để di chuyển giữa các dòng, mũi tên
        phải/trái để mở/thu nhánh hoặc về menu cha, Home/End tới dòng
        đầu/cuối.
      </p>
      <div tabIndex={0} role="region" aria-label="Cây quyền chức năng (cuộn dọc)" onKeyDown={onTreeKeyDown} className="max-h-[480px] overflow-y-auto rounded-md border border-slate-200 p-2 rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-inner">
        {visible.map((node, index) => {
          const isChecked = checkedSet.has(node.id);
          const isPartial = partial.has(node.id);
          const isCollapsed = collapsed.has(node.id);
          return (
            <div
              key={node.id}
              data-permission-row={index}
              id={rowId(flatIndex.get(node.id) ?? 0)}
              className={`flex min-h-[44px] items-center gap-1 rounded-xl border-l-2 px-1 py-1 text-sm text-slate-800 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC] ${isChecked ? 'border-l-[#0A5C8C] bg-[#F4F9FC]/80 font-medium' : isPartial ? 'border-l-amber-500 bg-amber-50/60' : 'border-l-transparent'} ${node.depth === 0 ? 'font-semibold text-slate-900' : ''}`}
              style={{ paddingLeft: `${node.depth * 24 + 4}px` }}
            >
              {node.hasChildren ? (
                <button
                  type="button"
                  data-permission-toggle=""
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
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-[#F4F9FC] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C]"
                >
                  <span aria-hidden="true">{isCollapsed ? '▸' : '▾'}</span>
                </button>
              ) : (
                <span className="w-11 shrink-0" aria-hidden="true" />
              )}
              <label className={`flex min-w-0 flex-1 items-center gap-2 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                <input
                  type="checkbox"
                  data-permission-check=""
                  checked={isChecked}
                  disabled={disabled}
                  ref={(el) => {
                    if (el) el.indeterminate = isPartial && !isChecked;
                  }}
                  onChange={(e) =>
                    onChange(togglePermission(nodes, checked, node.id, e.target.checked))
                  }
                  className="h-11 w-11 shrink-0 p-2.5"
                />
                <span className="min-w-0 break-words">
                  <span className="sr-only">Cấp {node.depth + 1}: </span>
                  <span aria-hidden="true" className="mr-2 inline-flex shrink-0 items-center rounded-full bg-[#0A4D73] px-2 py-0.5 align-middle text-[11px] font-bold text-white shadow-sm">Cấp {node.depth + 1}</span>
                  {node.text}
                  {node.value ? <span className="his-code-chip ml-1 align-middle text-slate-600">({node.value})</span> : null}
                </span>
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
