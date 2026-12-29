'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyErrorMessage } from '@his-next/i18n';
import { identityText } from '@/lib/identity-text';
import { auditDateDisplay } from '@/lib/audit-display'; // dot-2678 X-23
import { parseViDateToIso } from '@/lib/culture'; // dot-2690 X-23
import {
  clampedPagedPage,
  isConsistentPagedCounts,
  pagedCountStateLabel,
} from '@/lib/pagination'; // dot-2648/2687 X-36
import { ToChucBadge, ToChucState, ToChucStats } from './ToChucPremium';

/**
 * dot-2409 (verify389 review13): nối UI thật cho 2 action tổ chức
 * trước đây BFF-only.
 * - Organize_GetGridJson: lưới phân trang gốc Areas/Sys
 *   Organize/Index.cshtml (keyword Tên/Mã, sort CreateTime desc,
 *   cột Tên/Mã/Tên viết tắt/Phân loại/Điện thoại/WeChat/Fax/Email/
 *   Địa chỉ/Ghi chú/Thứ tự/Hiệu lực/Thời gian tạo/sửa cuối) qua
 *   HOSP.API GetPagintionListByTopOrg. Chỉ tra cứu: tạo/sửa/xóa đã
 *   có ở quản trị cây cơ sở phía trên (GetTreeGridJson) nên không
 *   nhân bản nút ghi tại đây. CategoryCode hiện mã gốc như formatter
 *   gốc khi không có bảng OrganizeType trong khung.
 * - Organize_GetTreeSelectJson: nguồn thả xuống cây cơ sở gốc
 *   (GetValidListByTopOrg, Node id/text/value=id/parentId) — chọn
 *   một cơ sở để xem vị trí trong cây; khác GetChildTreeSelectJson
 *   (chỉ nhánh cơ sở đang đăng nhập) đang dùng cho ô Cơ sở cha.
 * Parser fail-closed theo spec: lệch shape -> lỗi hiện rõ, không
 * lọc lặng thành rỗng giả; rỗng thật giữ nguyên.
 */

export interface OrganizeGridRow {
  id: string;
  name: string;
  code: string;
  shortName: string;
  categoryCode: string;
  telePhone: string;
  weChat: string;
  fax: string;
  email: string;
  address: string;
  description: string;
  px: string;
  active: boolean;
  createTime: string;
  lastModifyTime: string;
}

export interface OrganizeGridPage {
  rows: OrganizeGridRow[];
  total: number;
  page: number;
  records: number;
}

export interface OrganizeTreeNode {
  id: string;
  text: string;
  parentId: string | null;
}

function badData(): Error {
  return new Error('Máy chủ trả dữ liệu tổ chức không hợp lệ.');
}

function safeCount(v: unknown): number {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) throw badData();
  return v;
}

/** Chuỗi hiển thị: string|null|undefined thật; sai kiểu -> fail-closed. */
function textField(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') throw badData();
  return v.trim();
}

function dateField(v: unknown): string {
  const s = textField(v);
  // Formatter gốc "date" Y-m-d: naive hợp lệ cắt phần ngày như cũ.
  // dot-2690: giờ hỏng (25:00) hoặc ISO kèm múi giờ giữ nguyên
  // chuỗi để auditDateDisplay fail-closed/quy giờ Việt Nam, không
  // cắt tiền tố thành ngày hợp lệ giả.
  return /^\d{4}-\d{2}-\d{2}/.test(s) && parseViDateToIso(s)
    ? s.slice(0, 10)
    : s;
}

export function organizeGridFromData(data: unknown): OrganizeGridPage {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw badData();
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) throw badData();
  const total = safeCount(d.total);
  const records = safeCount(d.records);
  const page = safeCount(d.page);
  // dot-2554 (review85 X-36): bất biến producer chung dot-2533 —
  // total giả >records/trang trong total mà rỗng đều fail-closed.
  if (!isConsistentPagedCounts(d.rows.length, total, page, records)) throw badData();
  const rows = d.rows.map((r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw badData();
    const row = r as Record<string, unknown>;
    const id = identityText(row.Id);
    if (!id) throw badData();
    if (row.zt !== null && row.zt !== undefined && typeof row.zt !== 'string') throw badData();
    const px =
      row.px === null || row.px === undefined
        ? ''
        : typeof row.px === 'number' && Number.isSafeInteger(row.px)
          ? String(row.px)
          : typeof row.px === 'string'
            ? row.px.trim()
            : (() => { throw badData(); })();
    return {
      id,
      name: textField(row.Name),
      code: textField(row.Code),
      shortName: textField(row.ShortName),
      categoryCode: textField(row.CategoryCode),
      telePhone: textField(row.TelePhone),
      weChat: textField(row.WeChat),
      fax: textField(row.Fax),
      email: textField(row.Email),
      address: textField(row.Address),
      description: textField(row.Description),
      px,
      active: row.zt === '1',
      createTime: dateField(row.CreateTime),
      lastModifyTime: dateField(row.LastModifyTime),
    };
  });
  return { rows, total, page, records };
}

/**
 * dot-2687 (review126 X-36): nhãn đếm/trang lưới cơ sở 3 trạng
 * thái — trước đây rỗng thật (records=0, total trang=0 theo
 * EmptyPaged gốc) hiện "Trang 1/0 — 0 bản ghi" không thể có, và
 * khi đang tải/lỗi nav+nhãn aria-live biến mất hẳn (grid null)
 * nên live region không nói được trạng thái đếm. Nay loading/lỗi
 * -> chưa xác định (pagedCountStateLabel dùng chung), rỗng thật
 * "Trang 1/1 — 0 bản ghi", trang hiển thị kẹp về trang cuối thật.
 */
export function organizeGridCountLabel(state: {
  loading: boolean;
  error: string;
  page: number;
  grid: OrganizeGridPage | null;
}): string {
  const { loading, error, page, grid } = state;
  if (loading || error.trim() || !grid) {
    return pagedCountStateLabel({
      loading,
      error,
      total: null,
      unit: 'bản ghi',
      page,
      totalPages: null,
      pageWord: 'Trang',
    });
  }
  const safeTotalPages = Math.max(1, grid.total);
  const safePage = Math.min(Math.max(1, Math.trunc(grid.page) || 1), safeTotalPages);
  return `Trang ${safePage}/${safeTotalPages} — ${grid.records} bản ghi`;
}

export function buildOrganizeGridQuery(keyword: string, page: number, rows: number): string {
  const qs = new URLSearchParams({ action: 'Organize_GetGridJson' });
  const kw = keyword.trim();
  if (kw) qs.set('keyword', kw);
  qs.set('page', String(Number.isSafeInteger(page) && page >= 1 ? page : 1));
  qs.set('rows', String(Number.isSafeInteger(rows) ? Math.min(500, Math.max(1, rows)) : 10));
  return qs.toString();
}

export function organizeTreeFromData(data: unknown): OrganizeTreeNode[] {
  if (!Array.isArray(data)) throw badData();
  const seen = new Set<string>();
  return data.map((r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) throw badData();
    const row = r as Record<string, unknown>;
    const id = identityText(row.id);
    if (!id || seen.has(id)) throw badData();
    seen.add(id);
    const parentId =
      row.parentId === null || row.parentId === undefined ? null : identityText(row.parentId);
    if (row.parentId !== null && row.parentId !== undefined && !parentId) throw badData();
    return { id, text: textField(row.text), parentId: parentId || null };
  });
}

/** DFS giữ thứ tự backend; mồ côi/vòng lặp vẫn hiện thành gốc, không mất nút. */
export function flattenOrganizeTree(
  nodes: OrganizeTreeNode[],
): { node: OrganizeTreeNode; depth: number }[] {
  const ids = new Set(nodes.map((n) => n.id));
  const children = new Map<string, OrganizeTreeNode[]>();
  const roots: OrganizeTreeNode[] = [];
  for (const n of nodes) {
    if (n.parentId && ids.has(n.parentId) && n.parentId !== n.id) {
      const list = children.get(n.parentId) ?? [];
      list.push(n);
      children.set(n.parentId, list);
    } else {
      roots.push(n);
    }
  }
  const out: { node: OrganizeTreeNode; depth: number }[] = [];
  const visited = new Set<string>();
  const walk = (node: OrganizeTreeNode, depth: number) => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    out.push({ node, depth });
    for (const child of children.get(node.id) ?? []) walk(child, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  // Nút trong vòng lặp parent không tới được từ gốc: hiện phẳng ở cấp 0.
  for (const n of nodes) if (!visited.has(n.id)) walk(n, 0);
  return out;
}

async function bffJson(res: Response): Promise<unknown> {
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: string;
  } | null;
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

const PAGE_ROWS = 10;

export function OrganizeLookup() {
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [grid, setGrid] = useState<OrganizeGridPage | null>(null);
  const [gridLoading, setGridLoading] = useState(true);
  const [gridError, setGridError] = useState('');
  const [tree, setTree] = useState<OrganizeTreeNode[]>([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState('');
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  // dot-2705 (review129 X-21): nút phân trang disabled lúc tải làm
  // focus rơi về BODY — ghi nút đã bấm để trả focus khi tải xong
  // (chỉ khi focus vẫn ở BODY, không cướp focus đã chuyển đi;
  // nút đích disabled ở trang biên thì fallback nút kề).
  const focusReturnRef = useRef<{ id: string; fallbackId: string } | null>(null);

  useEffect(() => {
    if (gridLoading || !focusReturnRef.current) return;
    const { id, fallbackId } = focusReturnRef.current;
    focusReturnRef.current = null;
    if (document.activeElement === document.body) {
      const target = document.getElementById(id) as HTMLButtonElement | null;
      const fallback = document.getElementById(fallbackId) as HTMLButtonElement | null;
      (target && !target.disabled ? target : fallback && !fallback.disabled ? fallback : null)?.focus();
    }
  }, [gridLoading]);

  useEffect(() => {
    let cancelled = false;
    setGridLoading(true);
    // dot-2648 (X-36): không giữ nhãn đếm/trang của lọc cũ khi
    // đang tải lọc/trang mới (count chưa biết khác count cũ).
    setGrid(null);
    fetch(`/api/base?${buildOrganizeGridQuery(appliedKeyword, page, PAGE_ROWS)}`, {
      headers: { accept: 'application/json' },
    })
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        const parsed = organizeGridFromData(data);
        // dot-2648 (X-36): trang vượt cuối -> kẹp + effect tải lại
        // trang cuối thật, không hiện "Trang 2/1" rỗng giả.
        const clamped = clampedPagedPage(page, parsed.total);
        if (clamped < page) {
          setPage(clamped);
          return;
        }
        setGrid(parsed);
        setGridError('');
      })
      .catch((e) => {
        if (!cancelled) {
          setGrid(null);
          setGridError(friendlyErrorMessage(e, 'Không tải được danh sách cơ sở. Vui lòng thử lại.'));
        }
      })
      .finally(() => {
        if (!cancelled) setGridLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appliedKeyword, page, reloadTick]);

  useEffect(() => {
    let cancelled = false;
    setTreeLoading(true);
    fetch('/api/base?action=Organize_GetTreeSelectJson', {
      headers: { accept: 'application/json' },
    })
      .then(bffJson)
      .then((data) => {
        if (cancelled) return;
        setTree(organizeTreeFromData(data));
        setTreeError('');
      })
      .catch((e) => {
        if (!cancelled) {
          setTree([]);
          setTreeError(friendlyErrorMessage(e, 'Không tải được cây cơ sở. Vui lòng thử lại.'));
        }
      })
      .finally(() => {
        if (!cancelled) setTreeLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const search = useCallback(() => {
    setPage(1);
    setAppliedKeyword(keyword.trim());
  }, [keyword]);

  const flatTree = flattenOrganizeTree(tree);
  const selected = tree.find((n) => n.id === selectedOrgId);
  const selectedParent = selected?.parentId
    ? tree.find((n) => n.id === selected.parentId)
    : undefined;

  return (
    <section aria-labelledby="org-lookup-heading" className="his-surface mt-8">
      {/* dot-3303 premium: mục tra cứu dạng thẻ, tiêu đề có vạch màu. */}
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="mt-1 h-9 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-[#0A5C8C] to-[#5FA8CF]" />
        <div>
      <h2 id="org-lookup-heading" className="text-xl font-extrabold tracking-tight text-slate-900">Tra cứu cơ sở</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        Lưới danh sách cơ sở phân trang và cây chọn cơ sở toàn hệ thống như chức năng gốc.
        Tạo/sửa/xóa cơ sở ở mục quản trị phía trên.
      </p>
        </div>
      </div>
      {/* dot-3303 premium: chỉ số từ lưới/cây thật đã tải; chưa tải
          xong hoặc lỗi thì không hiện thẻ số. */}
      {grid && !gridError ? (
        <div className="mt-4">
          <ToChucStats
            testId="organize-stats"
            stats={[
              { label: 'Bản ghi cơ sở', value: String(grid.records), hint: 'Theo điều kiện tra cứu hiện tại', tone: 'ocean', icon: 'to-chuc' },
              { label: 'Đang hiển thị', value: String(grid.rows.length), hint: `Trang ${page} / ${Math.max(1, grid.total)} của lưới`, tone: 'navy', icon: 'menu' },
              { label: 'Cơ sở trên cây', value: String(flatTree.length), hint: 'Cơ sở còn hiệu lực trong cây chọn', tone: 'accent', icon: 'khoa-phong' },
              { label: 'Hiệu lực ở trang này', value: String(grid.rows.filter((r) => r.active).length), hint: 'Chỉ tính các dòng đang hiển thị', tone: 'slate', icon: 'phan-quyen' },
            ]}
          />
        </div>
      ) : null}

      {/* dot-2705 (X-21): form search landmark, Enter submit native;
          ô/nút khai aria-controls tới lưới đích luôn mounted. */}
      <form
        role="search"
        aria-label="Tìm kiếm cơ sở"
        className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 border-t-4 border-t-[#0A4D73] bg-gradient-to-b from-white to-slate-50 shadow-md"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <div>
          <label className="block text-sm font-medium text-slate-800" htmlFor="org-grid-keyword">
            Tên/Mã
          </label>
          <input
            id="org-grid-keyword"
            aria-controls="org-grid-panel"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tên/Mã"
            className="mt-1 min-h-[44px] w-56 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C]"
          />
        </div>
        <button
          type="submit"
          aria-controls="org-grid-panel"
          className="min-h-[44px] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:from-[#073B5C] hover:to-[#04263B]"
        >
          Tìm kiếm
        </button>
        <button
          type="button"
          aria-controls="org-grid-panel"
          onClick={() => setReloadTick((t) => t + 1)}
          className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-100"
        >
          Tải lại
        </button>
      </form>

      {gridError ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
          {gridError}
        </div>
      ) : null}

      <div id="org-grid-panel" className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm" tabIndex={0} role="region" aria-label="Bảng Tra cứu cơ sở (cuộn ngang)">
        <table className="tc5-table min-w-full border-collapse text-sm">
          <caption className="sr-only">Tra cứu cơ sở</caption>
          <thead>
            <tr className="bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] text-left text-white">
              {['Tên', 'Mã', 'Tên viết tắt', 'Phân loại cơ sở', 'Điện thoại', 'WeChat', 'Fax',
                'Email', 'Địa chỉ', 'Ghi chú', 'Thứ tự', 'Hiệu lực', 'Thời gian tạo',
                'Thời gian sửa cuối'].map((h) => (
                <th scope="col" key={h} className="whitespace-nowrap px-3 py-3 text-xs font-bold uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(grid?.rows ?? []).map((r) => (
              <tr key={r.id} className="border-b border-slate-100 text-slate-800">
                <td className="px-2 py-2">{r.name}</td>
                <td className="px-2 py-2 text-center"><span className="his-code-chip">{r.code}</span></td>
                <td className="px-2 py-2">{r.shortName}</td>
                <td className="px-2 py-2 text-center"><span className="his-code-chip">{r.categoryCode}</span></td>
                <td className="px-2 py-2">{r.telePhone}</td>
                <td className="px-2 py-2">{r.weChat}</td>
                <td className="px-2 py-2">{r.fax}</td>
                <td className="px-2 py-2">{r.email}</td>
                <td className="px-2 py-2">{r.address}</td>
                <td className="px-2 py-2">{r.description}</td>
                <td className="px-2 py-2">{r.px}</td>
                <td className="px-2 py-2 text-center"><ToChucBadge tone={r.active ? 'success' : 'neutral'}>{r.active ? 'Hiệu lực' : 'Không hiệu lực'}</ToChucBadge></td>
                <td className="px-2 py-2">{auditDateDisplay(r.createTime)}</td>
                <td className="px-2 py-2">{auditDateDisplay(r.lastModifyTime)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {gridLoading ? (
          <p role="status" className="his-state m-3 text-sm text-slate-700">Đang tải danh sách cơ sở…</p>
        ) : grid && grid.rows.length === 0 ? (
          <p className="his-state his-state-empty m-3 text-sm text-slate-700">Không có cơ sở nào khớp điều kiện tra cứu. Thử từ khóa khác hoặc tải lại danh sách.</p>
        ) : null}
      </div>

      {/* dot-2687 (X-36): nav/nhãn đếm luôn hiện (live region bền,
          không nhảy layout) — đang tải/lỗi nhãn nói chưa xác định,
          nút chuyển trang khóa khi chưa có grid thật. */}
      <nav aria-label="Phân trang danh sách cơ sở" className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-700">
        <span aria-live="polite" data-testid="organize-grid-count">
          {organizeGridCountLabel({
            loading: gridLoading,
            error: gridError,
            page,
            grid,
          })}
        </span>
        <button
          type="button"
          id="org-grid-prev"
          aria-controls="org-grid-panel"
          disabled={gridLoading || !grid || page <= 1}
          onClick={() => {
            focusReturnRef.current = { id: 'org-grid-prev', fallbackId: 'org-grid-next' };
            setPage((p) => Math.max(1, p - 1));
          }}
          className="min-h-[44px] rounded-md border border-slate-300 px-3 py-1 disabled:opacity-50 rounded-xl bg-white font-medium shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C]"
        >
          Trang trước
        </button>
        <button
          type="button"
          id="org-grid-next"
          aria-controls="org-grid-panel"
          disabled={gridLoading || !grid || page >= Math.max(1, grid.total)}
          onClick={() => {
            focusReturnRef.current = { id: 'org-grid-next', fallbackId: 'org-grid-prev' };
            setPage((p) => p + 1);
          }}
          className="min-h-[44px] rounded-md border border-slate-300 px-3 py-1 disabled:opacity-50 rounded-xl bg-white font-medium shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C]"
        >
          Trang sau
        </button>
      </nav>

      {/* dot-2705 (X-21): mục cây là landmark gắn tiêu đề; announcer
          thường trực báo cơ sở đã chọn/rỗng thật (hộp hiện hữu bên
          dưới không còn là live region mount-cùng-nội-dung). */}
      <section aria-labelledby="org-tree-heading" className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 border-t-4 border-t-[#0A4D73] bg-gradient-to-b from-white to-slate-50 shadow-md sm:p-5">
      <h3 id="org-tree-heading" className="text-lg font-extrabold tracking-tight text-slate-900">Cây chọn cơ sở</h3>
      <p className="sr-only" role="status">
        {selected
          ? `Đã chọn cơ sở ${selected.text || selected.id}${selectedParent ? `, cơ sở cấp trên ${selectedParent.text || selectedParent.id}` : ''}.`
          : !treeLoading && !treeError && tree.length === 0
            ? 'Không có cơ sở nào còn hiệu lực.'
            : ''}
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Toàn bộ cơ sở còn hiệu lực theo tổ chức cấp cao nhất, đúng nguồn thả xuống gốc.
      </p>
      {treeError ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm text-sm text-red-800">
          {treeError}
        </div>
      ) : null}
      <label className="mt-3 block text-sm font-medium text-slate-800" htmlFor="org-tree-select">
        Cơ sở
      </label>
      <select
        id="org-tree-select"
        aria-controls={
          selected
            ? 'org-selected-status org-tree-list'
            : flatTree.length > 0
              ? 'org-tree-list'
              : undefined
        }
        value={selectedOrgId}
        onChange={(e) => setSelectedOrgId(e.target.value)}
        disabled={treeLoading || !!treeError || tree.length === 0}
        className="mt-1 min-h-[44px] w-full max-w-md rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C]"
      >
        {/* dot-2666 (review123 X-36): prompt 3 trạng thái — chưa
            xác định (tải/lỗi) và rỗng thật không prompt chọn giả. */}
        <option value="">
          {treeLoading || treeError
            ? 'Chưa xác định được danh sách cơ sở có rỗng hay không.'
            : tree.length === 0
              ? 'Không có cơ sở nào còn hiệu lực.'
              : '==Vui lòng chọn=='}
        </option>
        {flatTree.map(({ node, depth }) => (
          <option key={node.id} value={node.id}>
            {'— '.repeat(depth)}
            {node.text || node.id}
          </option>
        ))}
      </select>
      {treeLoading ? (
        <div className="mt-3"><ToChucState kind="loading" role="status">Đang tải cây cơ sở…</ToChucState></div>
      ) : tree.length === 0 && !treeError ? (
        <div className="mt-3"><ToChucState kind="empty">Không có cơ sở nào còn hiệu lực.</ToChucState></div>
      ) : null}
      {selected ? (
        <p id="org-selected-status" className="mt-3 rounded-xl border border-[#C7DFEE] bg-[#F4F9FC] px-4 py-3 text-sm text-[#04263B] shadow-sm">
          Đã chọn: <strong>{selected.text || selected.id}</strong>
          {selectedParent ? <> — cơ sở cấp trên: {selectedParent.text || selectedParent.id}</> : null}
        </p>
      ) : null}
      {flatTree.length > 0 ? (
        <ul id="org-tree-list" className="tc5-tree mt-3 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-3 text-sm text-slate-800 shadow-md ring-1 ring-slate-200/60" aria-label="Cây cơ sở">
          {flatTree.map(({ node, depth }) => (
            <li key={node.id} style={{ paddingLeft: `${depth * 20 + 8}px` }} className={`flex min-h-[44px] flex-wrap items-center gap-2 rounded-xl border-l-2 px-2 py-1.5 hover:bg-[#F4F9FC] ${depth === 0 ? 'border-l-[#0A5C8C] bg-[#F4F9FC]/70 font-semibold text-[#04263B]' : 'border-l-slate-200'}`}>
              <span className="sr-only">Cấp {depth + 1}: </span>
              <span aria-hidden="true" className="inline-flex shrink-0 items-center rounded-full bg-[#0A4D73] px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">Cấp {depth + 1}</span>
              <span className="min-w-0 break-words">{node.text || node.id}</span>
            </li>
          ))}
        </ul>
      ) : null}
      </section>
    </section>
  );
}
