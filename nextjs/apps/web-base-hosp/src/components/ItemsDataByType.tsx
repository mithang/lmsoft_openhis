'use client';

import {
  PremiumIcon,
  PremiumKpiStrip,
  PremiumStateIcon,
} from '@/components/premium-he-thong';

import { useEffect, useMemo, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { BaseCrudClient, type BaseCrudConfig } from './BaseCrudClient';
import { identityText } from '@/lib/identity-text';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2830 X-36

/**
 * dot-1441: cây chọn loại từ điển cho quản trị ItemsData (residual
 * dot-1436/1399). Gốc .NET HOSP ItemsData/Index: cây trái
 * /ItemsType/GetTreeJson, CHƯA chọn nút thì tìm/thêm/sửa đều bị chặn
 * ("Vui lòng chọn nhóm từ điển lớn bên trái trước."), lưới trống; chọn
 * nút -> GetGridJson {itemId: node.id}; thêm/sửa form gốc không có ô
 * ItemId, submit ép postData.ItemId = node.id.
 * Contract API HOSP ItemsType_GetTreeJson (đã có sẵn trong BFF allowlist
 * base-actions.ts, kind 'any'): mảng phẳng Node{id=Sys_Items.Id (GUID
 * theo DB), text=Name, value=Code, parentId, hasChildren,...} — value
 * là Code, KHÔNG phải ItemId; ItemId lọc/ghi phải lấy node.id thật từ
 * API, tuyệt đối không hardcode GUID.
 * Quyết định: mặc định bắt buộc chọn như gốc (không có lựa chọn
 * mặc định — gốc không có, lưới chưa chọn là trống). Ô ItemId trong
 * form giữ sửa tay được (chính sách dot-1436, superset có chủ đích so với gốc ép cứng):
 * thêm mới điền sẵn node.id đã chọn, required cả thêm mới lẫn sửa.
 */

export interface ItemsTypeNode {
  id: string;
  text: string;
  /** Code của loại (Node.value gốc) — chỉ để hiển thị/tìm, không làm ItemId. */
  code: string;
  parentId: string;
}

/** Chuẩn hóa mảng phẳng GetTreeJson; bỏ nút thiếu id/text, trùng id giữ nút đầu. */
export function itemsTypeNodesFromData(data: unknown): ItemsTypeNode[] {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const out: ItemsTypeNode[] = [];
  for (const r of data) {
    if (!r || typeof r !== 'object') continue;
    const row = r as Record<string, unknown>;
    // dot-2059: id/text object/mảng/bool không thành '[object Object]'/
    // 'true' rồi làm ItemId lọc/ghi; rác như thiếu nút (mẫu identityText).
    const id = identityText(row.id);
    const text = identityText(row.text);
    if (!id || !text || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      text,
      // dot-1962: code/parentId đệm trắng: parentId ' p1 ' không
      // khớp id 'p1' làm nút con thanh gốc, code đệm hiện tho.
      code: identityText(row.value),
      parentId: identityText(row.parentId),
    });
  }
  return out;
}

/** Duyệt DFS theo parentId để thụt lề cây; gốc = parentId rỗng/'0'/không
 * có trong tập; nút mồ côi/vòng lặp vẫn hiện (depth 0) thay vì biến mất. */
export function flattenItemsTypeTree(
  nodes: ItemsTypeNode[],
): { node: ItemsTypeNode; depth: number }[] {
  const ids = new Set(nodes.map((n) => n.id));
  const children = new Map<string, ItemsTypeNode[]>();
  const roots: ItemsTypeNode[] = [];
  for (const n of nodes) {
    if (!n.parentId || n.parentId === '0' || !ids.has(n.parentId) || n.parentId === n.id) {
      roots.push(n);
    } else {
      const arr = children.get(n.parentId) ?? [];
      arr.push(n);
      children.set(n.parentId, arr);
    }
  }
  const out: { node: ItemsTypeNode; depth: number }[] = [];
  const visited = new Set<string>();
  const walk = (n: ItemsTypeNode, depth: number) => {
    if (visited.has(n.id)) return;
    visited.add(n.id);
    out.push({ node: n, depth });
    for (const c of children.get(n.id) ?? []) walk(c, depth + 1);
  };
  for (const r of roots) walk(r, 0);
  for (const n of nodes) if (!visited.has(n.id)) walk(n, 0);
  return out;
}

/** dot-2905 (review160 slice6 X-21 keyboard/aria-tree): meta
 * aria-tree cho danh sách treeitem ĐANG HIỆN (sau lọc) — vị trí/
 * cỡ nhóm anh em (cùng cha + cùng depth; cha bị lọc/mồ côi tính
 * nhóm gốc theo depth) và có con đang hiện hay không (dòng kế
 * sâu hơn trong DFS) để khai aria-posinset/setsize/expanded
 * đúng APG tree pattern. */
export function itemsTypeTreeMeta(
  visible: { node: ItemsTypeNode; depth: number }[],
): Map<string, { posInSet: number; setSize: number; hasChildren: boolean }> {
  const visibleIds = new Set(visible.map(({ node }) => node.id));
  const groupKey = ({ node, depth }: { node: ItemsTypeNode; depth: number }) =>
    `${depth}:${node.parentId && node.parentId !== node.id && visibleIds.has(node.parentId) ? node.parentId : ''}`;
  const groupSizes = new Map<string, number>();
  for (const item of visible) {
    const key = groupKey(item);
    groupSizes.set(key, (groupSizes.get(key) ?? 0) + 1);
  }
  const groupSeen = new Map<string, number>();
  const meta = new Map<
    string,
    { posInSet: number; setSize: number; hasChildren: boolean }
  >();
  visible.forEach((item, i) => {
    const key = groupKey(item);
    const posInSet = (groupSeen.get(key) ?? 0) + 1;
    groupSeen.set(key, posInSet);
    meta.set(item.node.id, {
      posInSet,
      setSize: groupSizes.get(key) ?? 1,
      hasChildren: i + 1 < visible.length && visible[i + 1].depth > item.depth,
    });
  });
  return meta;
}

/** Config CRUD ItemsData lọc theo loại đã chọn: list gửi itemId=node.id
 * thật, thêm mới ItemId điền sẵn node.id (sửa tay được, required). */
export function itemsDataConfigForType(selected: ItemsTypeNode): BaseCrudConfig {
  return {
    title: 'Quản trị mục từ điển',
    keywordPlaceholder: 'Tên/Mã',
    description:
      'Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.',
    listAction: 'ItemsData_GetGridJson',
    fixedParams: { itemId: selected.id },
    idField: 'Id',
    // dot-2470 (review 58, A386/A387): nhãn/thứ tự cột đúng
    // Index non-Areas gốc Tên/Mã/Cho phép sửa/Ghi chú/Hiệu
    // lực/Người tạo/Thời gian tạo/Sửa cuối/Thời gian sửa
    // cuối/Thứ tự; ItemId/ParentId không phải cột gốc nên
    // ẩn cột (form giữ ItemId required điền sẵn node đã
    // chọn + Mục cha tùy chọn như chính sách dot-1441).
    // dot-2609 (review104 X-02): placeholder Name/Code nguyên văn
    // ItemsData/Form gốc "Vui lòng nhập tên/mã"; px/Description gốc
    // không thuộc tính placeholder + ParentId superset nên rỗng
    // (trước thiếu placeholder -> trùng nhãn Tên/Mã/Mục cha/Ghi
    // chú/Thứ tự do BaseCrudClient placeholder ?? label).
    fields: [
      { name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' },
      { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' },
      {
        name: 'ItemId',
        label: 'Loại từ điển (ItemId)',
        required: true,
        placeholder: 'Mã loại từ điển (ItemId)',
        defaultValue: selected.id,
        hideInTable: true,
      },
      { name: 'ParentId', label: 'Mục cha', placeholder: '', hideInTable: true },
      { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true },
      { name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' },
      { name: 'zt', label: 'Hiệu lực' },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
      { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true },
      { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true },
      { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true },
      { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' },
    ],
    formAction: 'ItemsData_GetFormJson',
    submitAction: 'ItemsData_SubmitForm',
    editGateAllowEdit: true,
    note: `Đang lọc theo loại từ điển “${selected.text}” đã chọn ở cây phía trên. Khi thêm mới, ItemId được điền sẵn mã loại đã chọn; khi thêm mới hoặc sửa, ItemId đều bắt buộc (sửa tay được nếu cần chuyển mục sang loại khác).`,
  };
}

export function ItemsDataByType() {
  const [nodes, setNodes] = useState<ItemsTypeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  // dot-2828 (review149 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng nhánh lỗi/loading làm focus rơi BODY suốt chu
  // kỳ, xong không ai trả — pending {gốc, kề, panel} + armed
  // gate theo chu kỳ busy thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (loading) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [loading]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetch('/api/base?action=ItemsType_GetTreeJson', { headers: { accept: 'application/json' } })
      .then(async (res) => {
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          data?: unknown;
          error?: string;
        } | null;
        // dot-2058: error object/mảng không thành '[object Object]'.
        if (!res.ok || json?.ok !== true)
          throw new Error(
            typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
          );
        if (!cancelled) setNodes(itemsTypeNodesFromData(json.data));
      })
      .catch((e) => {
        if (!cancelled) {
          setNodes([]);
          setError(
            friendlyErrorMessage(
              e,
              'Không tải được cây loại từ điển. Vui lòng thử lại; phần tra cứu phía trên vẫn dùng được.',
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const flat = useMemo(() => flattenItemsTypeTree(nodes), [nodes]);
  const visible = useMemo(() => {
    const kw = filter.trim().toLowerCase();
    if (!kw) return flat;
    return flat.filter(
      ({ node }) =>
        node.text.toLowerCase().includes(kw) || node.code.toLowerCase().includes(kw),
    );
  }, [flat, filter]);
  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  // dot-2655 (X-21): roving tabindex theo APG tree pattern — chỉ
  // một treeitem là điểm dừng Tab (mục đang chọn nếu còn hiện sau
  // lọc, không thì mục hiện đầu tiên), còn lại đi bằng mũi tên.
  const tabbableId = visible.some(({ node }) => node.id === selectedId)
    ? selectedId
    : visible[0]?.node.id;
  // dot-2905: meta aria-tree theo danh sách đang hiện (sau lọc).
  const treeMeta = itemsTypeTreeMeta(visible);
  // dot-2830 (review149 X-36): nhãn đếm bền vững trên mọi
  // branch (trước chỉ sr-only "N khớp" khi đã tải + có nút);
  // loading/lỗi chưa xác định thắng cây cũ, rỗng thật Tổng
  // 0/0, lọc hiện khớp/tổng + hậu tố từ khóa (mẫu Catalog).
  const countLabel =
    !loading && !error
      ? `Tổng số: ${visible.length} / ${nodes.length} loại từ điển${filter.trim() ? ` — khớp từ khóa “${filter.trim()}”` : ''}`
      : pagedCountStateLabel({
          loading,
          error,
          total: nodes.length,
          unit: 'loại từ điển',
          page: 1,
          totalPages: null,
          showPage: false,
        });

  return (
    <section id="items-type-panel" tabIndex={-1} aria-busy={loading} aria-labelledby="items-type-heading" className="his-surface mt-6 border-t-4 border-t-[#0A5C8C]">
      {/* dot-3321 premium đợt 5: đầu mục + chỉ số thật của cây loại. */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">
          <PremiumIcon name="book" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="items-type-heading" className="text-xl font-extrabold tracking-tight text-slate-900">Loại từ điển</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
            Chọn một loại trong cây để xem và quản trị các mục thuộc loại đó, như trang gốc.
          </p>
        </div>
        {!loading && !error ? (
          <span className="inline-flex min-h-[36px] shrink-0 items-center rounded-full bg-[#0A4D73] px-3 py-1 text-sm font-bold text-white shadow-sm tabular-nums">
            {nodes.length} loại
          </span>
        ) : null}
      </div>
      <PremiumKpiStrip
        ariaLabel="Chỉ số cây loại từ điển"
        items={[
          {
            label: 'Loại trong cây',
            value: !loading && !error ? nodes.length : '—',
            note: 'Toàn bộ loại hệ thống gốc trả về',
            icon: 'layers',
          },
          {
            label: 'Đang khớp tìm kiếm',
            value: !loading && !error ? visible.length : '—',
            note: 'Theo ô tìm loại bên dưới',
            icon: 'search',
          },
          {
            label: 'Loại đang chọn',
            value: selected ? selected.text : 'Chưa chọn',
            note: selected
              ? 'Danh mục thuộc loại hiện bên dưới cây'
              : 'Chọn một loại để mở danh mục quản trị',
            icon: 'check',
          },
        ]}
      />
      <p className="mt-2 text-sm text-slate-600" data-testid="items-type-count" aria-live="polite">
        {countLabel}
      </p>
      {loading ? (
        <p role="status" className="his-state mt-4 flex items-start gap-3 text-sm font-medium text-slate-700">
          <PremiumStateIcon variant="loading" />
          <span className="min-w-0 pt-2">Đang tải cây loại từ điển…</span>
        </p>
      ) : error ? (
        <div role="alert" className="his-state his-state-error mt-4 text-sm text-red-800">
          <div className="flex items-start gap-3">
            <PremiumStateIcon variant="error" />
            <p className="min-w-0 break-words pt-2">{error}</p>
          </div>
          <button
            type="button"
            id="items-type-reload-btn"
            aria-controls="items-type-panel"
            onClick={() => {
              pendingFocusRef.current = { id: 'items-type-reload-btn', fallbackId: 'items-type-filter', panelId: 'items-type-panel' };
              setReloadTick((t) => t + 1);
            }}
            className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-4 py-2 font-semibold text-red-800 shadow-sm ring-1 ring-red-300 transition hover:bg-red-100"
          >
            Tải lại cây loại từ điển
          </button>
        </div>
      ) : nodes.length === 0 ? (
        <p className="his-state his-state-empty mt-4 flex items-start gap-3 text-sm text-slate-700">
          <PremiumStateIcon variant="empty" />
          <span className="min-w-0 pt-2">Chưa có loại từ điển nào trong hệ thống gốc.</span>
        </p>
      ) : (
        <>
          <input
            id="items-type-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Tìm loại từ điển theo tên/mã"
            aria-label="Tìm loại từ điển theo tên hoặc mã"
            className="mt-4 min-h-[48px] w-full max-w-md rounded-xl border border-slate-300 bg-white px-4 py-2 text-base text-slate-900 shadow-sm transition focus:border-[#0A5C8C] focus:outline-none focus:ring-2 focus:ring-[#0A5C8C]/30"
          />
          {visible.length === 0 ? (
            <p role="status" className="his-state his-state-empty mt-3 flex items-start gap-3 text-sm text-slate-700">
              <PremiumStateIcon variant="empty" />
              <span className="min-w-0 pt-2">Không có loại từ điển khớp từ khóa.</span>
            </p>
          ) : (
            <div
              role="tree"
              aria-label="Cây loại từ điển"
              onKeyDown={(e) => {
                if (
                  !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(
                    e.key,
                  )
                )
                  return;
                const items = Array.from(
                  e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="treeitem"]'),
                );
                const idx = items.indexOf(document.activeElement as HTMLButtonElement);
                if (idx < 0 || items.length === 0) return;
                e.preventDefault();
                // dot-2905 (APG tree): cây luôn mở (không thu gọn)
                // nên ArrowRight tới con đầu tiên nếu có, ArrowLeft
                // về nút cha gần nhất đang hiện; nút lá/gốc giữ
                // nguyên focus thay vì cuộn ngang vùng cây.
                if (e.key === 'ArrowRight') {
                  if (idx + 1 < visible.length && visible[idx + 1].depth > visible[idx].depth)
                    items[idx + 1]?.focus();
                  return;
                }
                if (e.key === 'ArrowLeft') {
                  for (let j = idx - 1; j >= 0; j -= 1) {
                    if (visible[j].depth < visible[idx].depth) {
                      items[j]?.focus();
                      break;
                    }
                  }
                  return;
                }
                const next =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? items.length - 1
                      : Math.min(items.length - 1, Math.max(0, idx + (e.key === 'ArrowDown' ? 1 : -1)));
                items[next]?.focus();
              }}
              className="mt-3 max-h-80 overflow-y-auto rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/40 p-2 shadow-inner"
            >
              {visible.map(({ node, depth }) => (
                <button
                  key={node.id}
                  type="button"
                  role="treeitem"
                  aria-level={depth + 1}
                  aria-expanded={treeMeta.get(node.id)?.hasChildren ? true : undefined}
                  aria-posinset={treeMeta.get(node.id)?.posInSet}
                  aria-setsize={treeMeta.get(node.id)?.setSize}
                  aria-selected={node.id === selectedId}
                  aria-controls={node.id === selectedId ? 'items-data-panel' : undefined}
                  tabIndex={node.id === tabbableId ? 0 : -1}
                  onClick={() => setSelectedId(node.id)}
                  style={{ paddingLeft: `${12 + depth * 20}px` }}
                  className={`flex min-h-[48px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                    node.id === selectedId
                      ? 'bg-gradient-to-r from-[#0A4D73] to-[#062F49] font-semibold text-white shadow-md shadow-[#062F49]/20'
                      : 'text-slate-800 hover:bg-[#F4F9FC] hover:text-[#04263B]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      node.id === selectedId
                        ? 'bg-white/15 text-white ring-1 ring-white/30'
                        : 'bg-[#F4F9FC] text-[#073B5C] ring-1 ring-[#E3F0F7]'
                    }`}
                  >
                    <PremiumIcon name="book" className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 break-words">{node.text}</span>
                  {node.code ? (
                    <span className={node.id === selectedId ? 'text-[#E3F0F7]' : 'text-slate-500'}>
                      {' '}
                      ({node.code})
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {/* dot-2698 (review128 X-21): announcer thường trực báo
          danh mục của loại đã chọn hiện bên dưới, focus giữ tại
          treeitem (APG/GOV.UK status). */}
      <p className="sr-only" role="status">
        {selected
          ? `Đã chọn loại từ điển ${selected.text}; danh mục thuộc loại này hiện bên dưới.`
          : ''}
      </p>
      {selected ? (
        <section
          id="items-data-panel"
          aria-label={`Danh mục thuộc loại ${selected.text}`}
        >
          <BaseCrudClient key={selected.id} config={itemsDataConfigForType(selected)} />
        </section>
      ) : !loading && !error && nodes.length > 0 ? (
        <p className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50 to-white p-4 text-sm font-medium text-amber-900 shadow-sm">
          <PremiumStateIcon variant="empty" />
          <span className="min-w-0 pt-2">Vui lòng chọn nhóm từ điển lớn bên trái trước.</span>
        </p>
      ) : null}
    </section>
  );
}
