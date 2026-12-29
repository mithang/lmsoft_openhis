'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { extractCatalogRows } from '@/lib/drug-dictionary';
import { identityText } from '@/lib/identity-text';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { formatViDecimalCell } from '@/lib/culture'; // dot-2544
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2709 X-36

export type Row = Record<string, unknown>;

export interface CatalogColumn {
  key: string;
  header: string;
  mono?: boolean;
  /** Field dữ liệu trong row; mặc định = key. */
  field?: string;
  /** 'text' mặc định; 'count' = đếm key của object; 'keys' = liệt kê key của object. */
  format?: 'text' | 'count' | 'keys';
}

export function cellText(value: unknown, format: CatalogColumn['format'], key?: string): string {
  // dot-1941: chuỗi trắng đệm ('   ') trước đây không phải '' nên
  // hiện o trong thay vi —; tên đệm trắng hiện nguyên van. Trim
  // hiển thị/tìm kiểm, du liệu gốc/payload không đổi.
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return '—';
  // dot-2544: khóa số base-hosp format vi-VN chính xác trước nhánh
  // bool (bool tại khóa số -> '—', không Có/Không giả).
  if (!format || format === 'text') {
    const vi = formatViDecimalCell(value, key);
    if (vi !== null) return vi;
  }
  // dot-2056: bool/số không hữu hạn ở cột count/keys trước đây lọt
  // String(value) thành 'true'/'Infinity' (CIS đã sửa dot-1652/1607).
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'number' && !Number.isFinite(value)) return '—';
  if (format === 'count') {
    if (typeof value === 'object') return `${Object.keys(value as Record<string, unknown>).length} mục`;
    return String(value).trim(); // dot-1950: count chuỗi đệm (verify dot-1941 residual)
  }
  if (format === 'keys') {
    if (typeof value === 'object') {
      const keys = Object.keys(value as Record<string, unknown>).map((k) => k.trim()).filter(Boolean);
      if (keys.length === 0) return '—';
      const joined = keys.join(', ');
      // dot-2045: như CIS dot-2044 — cắt 150 ký tự phải báo tổng
      // số mục, không chỉ '…' giấu phần còn lại.
      return joined.length > 150
        ? `${joined.slice(0, 150)}… (tổng ${keys.length} mục)`
        : joined;
    }
    return String(value).trim(); // dot-1950: keys chuỗi đệm
  }
  return formatCellValue(value, key).trim();
}


// dot-3292 (premium redesign slice D): style tự chứa, scope duy nhất
// .bh-catalog3292 — không sửa globals/Shell/AppTable dùng chung,
// không đổi API/logic. Bảng cuộn trong container (overflow auto +
// max-height, min-width) nên mobile không tràn trang; header sticky
// + gradient đậm chữ trắng như BaseCrudClient (dot-3332: gradient
// nhạt cũ đè cả rule đậm .tc5-scope vì <style> inline đứng
// sau stylesheet, làm header Khoa/Phòng nhạt hơn bảng quản trị),
// zebra + hover, badge trạng thái Có/Không.
// dot-3338 (OCEAN bảng/form): header #073B5C->#0A4D73 chữ trắng,
// zebra trắng/#F4F9FC, hover #E8F3F9, nút chính/đang chọn đặc
// #0A5C8C, focus ring xanh biển, badge điềm đạm (xanh lá chỉ
// trạng thái Có/Đang dùng); ô tìm cao 48px. API/logic giữ nguyên.
const premiumCatalogCss = `
.bh-catalog3292 .bh-toolbar{background:linear-gradient(180deg,#fff,#f8fafc);border:1px solid #e2e8f0;border-radius:1rem;padding:1rem;box-shadow:0 1px 2px rgb(15 23 42/.04),0 10px 28px -14px rgb(15 23 42/.18)}
.bh-catalog3292 .bh-table-wrap{max-height:min(72vh,760px);overscroll-behavior:contain;scrollbar-gutter:stable}
.bh-catalog3292 .bh-table-wrap:focus-visible{outline:3px solid rgb(10 92 140/.45);outline-offset:2px}
.bh-catalog3292 .bh-table-wrap:not(:has(table)){padding:1.5rem}
.bh-catalog3292 .bh-table-wrap>div{overflow:visible;border:0;border-radius:0}
.bh-catalog3292 table{min-width:560px;border-collapse:separate;border-spacing:0}
.bh-catalog3292 thead th{position:sticky;top:0;z-index:2;background:linear-gradient(180deg,#073B5C,#0A4D73);color:#fff;font-size:.75rem;font-weight:800;letter-spacing:.055em;text-transform:uppercase;white-space:nowrap;padding:.9rem 1rem;border-bottom:2px solid #0A5C8C;box-shadow:0 10px 18px -12px rgb(8 47 73/.65)}
.bh-catalog3292 thead th:first-child{border-top-left-radius:1rem}
.bh-catalog3292 thead th:last-child{border-top-right-radius:1rem}
.bh-catalog3292 tbody td{padding:.75rem 1rem;line-height:1.55;vertical-align:top}
.bh-catalog3292 tbody tr{transition:background-color .15s ease}
.bh-catalog3292 tbody tr:nth-child(odd){background:#fff}
.bh-catalog3292 tbody tr:nth-child(even){background:#F4F9FC}
.bh-catalog3292 tbody tr:hover{background:#E8F3F9;box-shadow:inset 3px 0 0 #0A5C8C}
.bh-catalog3292 .bh-badge{display:inline-flex;align-items:center;gap:.4rem;min-height:28px;padding:.15rem .65rem;border-radius:999px;border:1px solid;font-size:.8125rem;font-weight:600;line-height:1.25;white-space:nowrap}
.bh-catalog3292 .bh-badge::before{content:"";width:.5rem;height:.5rem;flex:none;border-radius:999px;background:currentColor}
.bh-catalog3292 .bh-badge-on{background:#EAF6EE;border-color:#A9D6B5;color:#166534}
.bh-catalog3292 .bh-badge-off{background:#FBF3E4;border-color:#E3CDA3;color:#9A3412}
.bh-catalog3292 .bh-pagination{background:linear-gradient(180deg,#fff,#f8fafc);border:1px solid #e2e8f0;border-radius:1rem;padding:.5rem .75rem;box-shadow:0 1px 2px rgb(15 23 42/.04)}
.bh-catalog3292 .bh-count-pill{display:inline-flex;align-items:center;min-height:44px;padding:.25rem .8rem;border-radius:999px;background:#F4F9FC;border:1px solid #B9D6E6;color:#073B5C;font-weight:600}
.bh-catalog3292 button:disabled{cursor:not-allowed}
@media (max-width:640px){.bh-catalog3292 .bh-toolbar{padding:.75rem}.bh-catalog3292 .bh-table-wrap{max-height:65vh}}
@media (prefers-reduced-motion:reduce){.bh-catalog3292 tbody tr{transition:none}}
@media (forced-colors:active){.bh-catalog3292 thead th{background:Canvas;color:CanvasText;box-shadow:none}}
@media print{.bh-catalog3292 thead th{background:#fff;color:#000;border-bottom:1px solid #000;box-shadow:none}}
`;
const catalogBadgeOnCls = 'bh-badge bh-badge-on';
const catalogBadgeOffCls = 'bh-badge bh-badge-off';
const catalogPageBtnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 shadow-sm transition hover:border-[#0A5C8C] hover:bg-[#F4F9FC] hover:text-[#073B5C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/25 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-40 disabled:shadow-none';

/**
 * Bảng danh mục dùng chung chỉ-đọc (dot-55 #60): tải qua BFF
 * GET /api/danh-muc/<slug> → {ok:true, data:[...]} hoặc {ok:false, error}.
 * Tìm kiếm theo tên/mã + phân trang client-side. Trạng thái
 * loading / empty / error / success đầy đủ. Không nút thêm/sửa/xóa.
 */
export function CatalogClient({
  slug,
  testId,
  columns,
  searchKeys,
  searchPlaceholder,
  caption,
  pageSize = 10,
  emptyTitle = 'Chưa có dữ liệu',
  emptyDescription,
  rowKeyFields,
  source,
  onSelectRow,
  selectLabel = 'Xem',
  selectControlsId,
  /** URL BFF khác mặc định /api/danh-muc/<slug> (dot-113: /api/drug-usage, /api/drug-formulations). */
  fetchUrl,
}: {
  slug: string;
  testId: string;
  columns: CatalogColumn[];
  searchKeys: string[];
  searchPlaceholder: string;
  caption: string;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Các field ghép thành key dòng (không truyền function qua ranh giới server/client). */
  rowKeyFields: string[];
  source: string;
  onSelectRow?: (row: Row) => void;
  selectLabel?: string;
  /** dot-2658 (X-21): id panel hiện khi chọn dòng (aria-controls). */
  selectControlsId?: string;
  fetchUrl?: string;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  // dot-2658 (X-21): dòng đang chọn (toggle pressed + nền nhấn)
  // — trước đây bấm "Xem…" không dấu hiệu dòng nào đang mở panel.
  const [selectedRow, setSelectedRow] = useState<Row | null>(null);
  // dot-2712 (X-21): nút phân trang disabled ở trang biên làm
  // focus rơi BODY — ghi nút gốc + nút kề, effect trả focus sau
  // khi trang đổi chỉ khi focus đã rơi (không cướp focus).
  const focusReturnRef = useRef<{ id: string; fallbackId: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    setLoadError(null);
    setPage(1);
    setQuery('');
    fetch(fetchUrl ?? `/api/danh-muc/${slug}`, { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) {
          throw new Error(
            typeof body?.error === 'string' && body.error.trim() ? body.error.trim() :
              (r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`),
          );
        }
        // Chấp nhận cả data mảng lẫn data {rows} (BFF /api/drug-usage trả dạng phân trang).
        const rows = extractCatalogRows(body);
        if (!rows) throw new Error('máy chủ trả dữ liệu không phải danh sách.');
        if (!cancelled) setRows(rows as Row[]);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [slug, fetchUrl]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      searchKeys
        .map((k) => cellText(r[k], 'text'))
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  useEffect(() => {
    if (!focusReturnRef.current) return;
    const { id, fallbackId } = focusReturnRef.current;
    focusReturnRef.current = null;
    if (document.activeElement === document.body) {
      const target = document.getElementById(id) as HTMLButtonElement | null;
      const fallback = document.getElementById(fallbackId) as HTMLButtonElement | null;
      (target && !target.disabled ? target : fallback && !fallback.disabled ? fallback : null)?.focus();
    }
  }, [safePage]);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  // dot-2655 (X-21): nút dòng onSelectRow trước đây trùng tên mọi
  // dòng (vd "Xem bác sĩ"); aria-label gắn định danh 2 cột đầu
  // đang hiện (mã + tên) như nút dòng Orgs/SystemApps.
  const rowIdentity = (r: Row): string =>
    columns
      .slice(0, 2)
      .map((c) => cellText(r[c.field ?? c.key], c.format, c.field ?? c.key))
      .filter((v) => v !== '—')
      .join(' — ') || caption;

  // dot-2709 (review130 X-36): nhãn đếm aria-live bền vững 3
  // trạng thái phía trên branch loading/lỗi/bảng (CatalogClient
  // dùng chung nhiều danh mục); thành công giữ nguyên văn nhãn
  // lọc/tổng + hậu tố từ khóa, rỗng thật hiện Tổng số: 0 / N.
  const countLabel =
    rows !== null && !loadError
      ? `Tổng số: ${filtered.length} / ${rows.length} dòng${query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}`
      : pagedCountStateLabel({
          loading: rows === null && !loadError,
          error: loadError ?? '',
          total: null,
          unit: 'dòng',
          page: safePage,
          totalPages: null,
        });

  return (
    <div className="bh-catalog3292 min-w-0 max-w-full">
      <style>{premiumCatalogCss}</style>
      {/* dot-2712 (X-21): search landmark + submit native (Enter
          không còn no-op trong div trần), ô tìm controls lưới. */}
      <form
        role="search"
        aria-label={`Tìm kiếm ${caption}`}
        className="bh-toolbar mb-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="flex min-w-0 grow flex-col gap-1.5 text-sm font-semibold text-slate-800">
          {searchPlaceholder}
          <input
            type="search"
            aria-controls={`${testId}-grid-panel`}
            data-testid={`${testId}-search`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="min-h-[48px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)] caret-[#0A5C8C] outline-none transition placeholder:text-slate-400 hover:border-[#5B93B5] focus:border-[#0A5C8C] focus:ring-4 focus:ring-[#0A5C8C]/20"
          />
        </label>
      </form>

      <p className="bh-count-pill mb-3 text-sm" data-testid={`${testId}-count`}>{countLabel}</p>

      {loadError ? (
        <div data-testid={`${testId}-error`} className="rounded-2xl border border-red-100 bg-red-50/60 p-4 shadow-sm">
          <ErrorState title="Không tải được danh sách" description={loadError} />
          <p className="mt-3 border-l-2 border-[#B9D6E6] pl-2 text-xs text-slate-500">Nguồn: {source}</p>
        </div>
      ) : rows === null ? (
        <div data-testid={`${testId}-loading`} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <LoadingState label="Đang tải danh sách…" />
        </div>
      ) : (
        <>
      <p className="sr-only" role="status">
        {`${countLabel}. Trang ${safePage} / ${totalPages}.`}
        {selectedRow ? ` Đã chọn ${rowIdentity(selectedRow)}.` : ''}
      </p>
      <div
        id={`${testId}-grid-panel`}
        data-testid={`${testId}-table`}
        className="bh-table-wrap max-w-full overflow-auto rounded-2xl border border-slate-200 bg-white shadow-[0_10px_32px_-16px_rgba(15,23,42,0.22)]"
        tabIndex={0}
        role="region"
        aria-label={`Bảng ${caption} (cuộn ngang)`}
      >
        <AppTable
          caption={caption}
          columns={[
            ...columns.map((c) => ({
              key: c.key,
              header: c.header,
              render: (r: Row) => {
                // dot-3292: chỉ trình bày — giá trị cellText giữ
                // nguyên, trạng thái Có/Không/Đang dùng/Ngừng
                // dùng bọc badge, còn lại hiển thị như cũ.
                const text = cellText(r[c.field ?? c.key], c.format, c.field ?? c.key);
                if (text === 'Có' || text === 'Đang dùng (1)' || text === 'Đang dùng') {
                  return <span className={catalogBadgeOnCls}>{text}</span>;
                }
                if (text === 'Không' || text === 'Ngừng dùng (0)' || text === 'Ngừng dùng') {
                  return <span className={catalogBadgeOffCls}>{text}</span>;
                }
                return c.mono ? (
                  <span className="break-all font-mono text-[13px] font-medium text-slate-700">{text}</span>
                ) : (
                  text
                );
              },
            })),
            ...(onSelectRow
              ? [
                  {
                    key: '__select',
                    header: '',
                    render: (r: Row) => (
                      <button
                        type="button"
                        data-testid={`${testId}-select-${identityText(r[searchKeys[0] ?? ''])}`}
                        aria-label={`${selectLabel} ${rowIdentity(r)}`}
                        aria-pressed={selectedRow === r}
                        aria-controls={selectedRow === r ? selectControlsId : undefined}
                        onClick={() => {
                          setSelectedRow(r);
                          onSelectRow(r);
                        }}
                        className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-4 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/25 focus-visible:ring-offset-2 active:translate-y-px ${
                          selectedRow === r
                            ? 'border-[#0A5C8C] bg-[#0A5C8C] text-white shadow-[0_10px_24px_-12px_rgba(7,59,92,0.55)] hover:bg-[#084A73]'
                            : 'border-slate-300 bg-white text-slate-800 hover:border-[#0A5C8C] hover:bg-[#F4F9FC] hover:text-[#073B5C]'
                        }`}
                      >
                        {selectLabel}
                      </button>
                    ),
                  },
                ]
              : []),
          ]}
          rows={pageRows}
          getRowKey={(row, i) => {
            const k = rowKeyFields.map((f) => identityText(row[f])).join('|'); // dot-2062: rác -> '' rồi fallback String(i)
            // Hậu tố :i để key luôn duy nhất — dữ liệu thật có dòng trùng key
            // (dot-113: dạng bào chế mã 34 xuất hiện 2 lần với cùng nội dung).
            const base = k.replace(/\|+$/, '') || String(i);
            return `${base}::${i}`;
          }}
          emptyTitle={query.trim() ? 'Không tìm thấy dòng nào' : emptyTitle}
          emptyDescription={
            query.trim()
              ? 'Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
              : (emptyDescription ?? 'Danh sách hiện đang trống.')
          }
        />
      </div>

      {totalPages > 1 ? (
        <nav aria-label={`Phân trang ${caption}`} className="bh-pagination mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600" data-testid={`${testId}-pagination`}>
          <span className="bh-count-pill">Trang {safePage} / {totalPages} — {filtered.length} dòng.</span>
          <button
            type="button"
            id={`${testId}-prev`}
            aria-controls={`${testId}-grid-panel`}
            data-testid={`${testId}-prev`}
            disabled={safePage <= 1}
            onClick={() => {
              focusReturnRef.current = { id: `${testId}-prev`, fallbackId: `${testId}-next` };
              setPage(safePage - 1);
            }}
            className={catalogPageBtnCls}
          >
            Trang trước
          </button>
          <button
            type="button"
            id={`${testId}-next`}
            aria-controls={`${testId}-grid-panel`}
            data-testid={`${testId}-next`}
            disabled={safePage >= totalPages}
            onClick={() => {
              focusReturnRef.current = { id: `${testId}-next`, fallbackId: `${testId}-prev` };
              setPage(safePage + 1);
            }}
            className={catalogPageBtnCls}
          >
            Trang sau
          </button>
        </nav>
      ) : null}

      <p className="mt-3 border-l-2 border-[#B9D6E6] pl-2 text-xs text-slate-500">Nguồn: {source}</p>
        </>
      )}
    </div>
  );
}
