'use client';
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText, identityText } from '@/lib/identity-text';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { catalogCellText, type CatalogCellFormat } from '@/lib/catalog-cell-text';
import { extractCatalogRows } from '@/lib/drug-dictionary';

export type Row = Record<string, unknown>;

export interface CatalogColumn {
  key: string;
  header: string;
  mono?: boolean;
  /** Field dữ liệu trong row; mặc định = key. */
  field?: string;
  /**
   * 'text' mặc định; 'count' = số phần tử mảng (sys-items `items`) hoặc số
   * key của object; 'keys' = liệt kê mã mục của mảng / key của object
   * (dot-1382: `items` là mảng {name,code,zt}, không phải dictionary).
   */
  format?: CatalogCellFormat;
  /** dot-1410: nhãn Việt theo mã giá trị (vd zt '1'/'0'); mã lạ giữ nguyên. Chỉ hiển thị. */
  valueLabels?: Record<string, string>;
}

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
  fetchUrl?: string;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  // dot-3397: thử tải lại tại chỗ khi lỗi, không bắt tải lại cả trang.
  const [reloadSeq, setReloadSeq] = useState(0);
  // Vòng 23 S3 (a11y): nút xóa từ khóa tự gỡ khỏi DOM khi bấm và
  // nút phân trang tự disable khi tới biên — cả hai đều làm rơi
  // tiêu điểm về body nếu không trả về ô tìm/dòng trạng thái trang.
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pageStatusRef = useRef<HTMLSpanElement>(null);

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
            errorText(
              body?.error,
              r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`,
            ),
          );
        }
        // Chấp nhận cả data mảng lẫn data {rows} (BFF /api/drug-usage trả dạng phân trang).
        const rows = extractCatalogRows(body);
        if (!rows) throw new Error('Máy chủ trả dữ liệu không phải danh sách.');
        if (!cancelled) setRows(rows as Row[]);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [slug, fetchUrl, reloadSeq]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      searchKeys
        .map((k) => catalogCellText(r[k], 'text'))
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  // Vòng 23 S3: tới trang đầu/cuối thì nút vừa bấm bị disable và
  // mất tiêu điểm — chuyển về dòng trạng thái trang (aria-current);
  // trang giữa nút còn dùng được nên giữ nguyên tiêu điểm tại nút.
  function gotoPage(next: number) {
    // Vòng 33 S2: nút biên aria-disabled vẫn bấm được — guard
    // chặn chuyển ngoài biên, tiêu điểm ở lại nút.
    if (next < 1 || next > totalPages) return;
    setPage(next);
    if (next <= 1 || next >= totalPages) pageStatusRef.current?.focus();
  }
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loadError) {
    return (
      <div data-testid={`${testId}-error`} className="min-w-0">
        <ErrorState title="Không tải được danh sách" description={loadError} onRetry={() => setReloadSeq((n) => n + 1)} />
        <p className="mt-2 text-sm text-[var(--his-ocean-text-muted)]">Nguồn: {source}</p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid={`${testId}-loading`}>
        <LoadingState label="Đang tải danh sách…" />
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full">
      <div className="mb-4 flex flex-wrap items-end gap-2 rounded-2xl border border-[var(--his-ocean-border)] bg-[#F4F9FC] p-3 shadow-[var(--his-shadow-sm)] sm:p-4">
        <label className="flex min-w-0 grow flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          {searchPlaceholder}
          <input
            ref={searchInputRef}
            aria-label={`${searchPlaceholder} — ${caption}`}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid={`${testId}-search`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="min-h-[44px] w-full min-w-0 rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none transition-shadow placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          />
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid={`${testId}-clear-search`}
            aria-label={`Xóa từ khóa tìm kiếm ${caption}`}
            onClick={() => {
              setQuery('');
              setPage(1);
              searchInputRef.current?.focus();
            }}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition-colors hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)]"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      {/* Vòng 18 S3: dải KPI từ dữ liệu thật (khớp lọc / tổng / trang),
          giữ nguyên data-testid + câu tổng số cho kiểm tra cũ. */}
      <div role="status" aria-live="polite" data-testid={`${testId}-count`} className="mb-3 min-w-0">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Tổng quan danh mục">
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#1283C3]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Đang khớp</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-[var(--his-ocean-deep)]">{filtered.length}</p>
            <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">
              Tổng số: {filtered.length} / {rows.length} dòng
              {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
            </p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#0A5C8C]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Đang hiển thị</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-[var(--his-ocean-deep)]">{pageRows.length}</p>
            <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">dòng trên trang hiện tại</p>
          </li>
          <li className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#073B5C]" />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Trang</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-[var(--his-ocean-deep)]">{safePage} / {totalPages}</p>
            <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">theo điều kiện lọc hiện tại</p>
          </li>
        </ul>
      </div>

      <div data-testid={`${testId}-table`} role="region" aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0} className="min-w-0 max-w-full overflow-x-auto rounded-2xl border border-[var(--his-ocean-border)] bg-white shadow-[var(--his-shadow-sm)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <div className="his-crud-table min-w-0 max-w-full">
        <AppTable
          caption={caption}
          columns={[
            ...columns.map((c) => ({
              key: c.key,
              header: c.header,
              render: (r: Row) =>
                c.mono ? (
                  <span className="break-all font-mono text-[13px]">{catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)}</span>
                ) : (
                  catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)
                ),
            })),
            ...(onSelectRow
              ? [
                  {
                    key: '__select',
                    header: 'Thao tác',
                    render: (r: Row) => {
                      // Vòng 23 S3: nhãn nút dòng nêu tên + mã (hai
                      // khóa đầu) thay vì chỉ giá trị khóa đầu tiên.
                      const identity = searchKeys.slice(0, 2)
                        .map((k) => identityText(r[k]))
                        .filter(Boolean)
                        .join(' — ');
                      return (
                      <button
                        type="button"
                        data-testid={`${testId}-select-${identityText(r[searchKeys[0] ?? ''])}`}
                        aria-label={`${selectLabel} ${caption}${identity ? ` ${identity}` : ''}`}
                        onClick={() => onSelectRow(r)}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-primary)] transition-colors hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)]"
                      >
                        {selectLabel}
                      </button>
                      );
                    },
                  },
                ]
              : []),
          ]}
          rows={pageRows}
          getRowKey={(row, i) => {
            const k = rowKeyFields.map((f) => identityText(row[f])).join('|'); // dot-2062: rác -> '' rồi fallback String(i), mã đệm trim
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
      </div>

      {totalPages > 1 ? (
        <nav aria-label={`Phân trang ${caption}`} className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--his-ocean-text-muted)]" data-testid={`${testId}-pagination`}>
          <span ref={pageStatusRef} tabIndex={-1} role="status" aria-live="polite" aria-current="page" className="inline-flex min-h-[44px] items-center rounded-lg px-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">Trang {safePage} / {totalPages} — {filtered.length} dòng.</span>
          <button
            type="button"
            data-testid={`${testId}-prev`}
            aria-label={safePage <= 1 ? `Trang trước — đã ở trang đầu tiên, không có trang trước — ${caption}` : `Trang trước, tới trang ${safePage - 1} — ${caption}`}
            aria-disabled={safePage <= 1}
            onClick={() => gotoPage(safePage - 1)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-primary)] transition-colors hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] aria-disabled:cursor-not-allowed aria-disabled:border-[var(--his-ocean-border)] aria-disabled:bg-[var(--his-ocean-bg)] aria-disabled:text-[var(--his-ocean-text-muted)]"
          >
            Trang trước
          </button>
          <button
            type="button"
            data-testid={`${testId}-next`}
            aria-label={safePage >= totalPages ? `Trang sau — đã ở trang cuối cùng, không có trang sau — ${caption}` : `Trang sau, tới trang ${safePage + 1} — ${caption}`}
            aria-disabled={safePage >= totalPages}
            onClick={() => gotoPage(safePage + 1)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-primary)] transition-colors hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] aria-disabled:cursor-not-allowed aria-disabled:border-[var(--his-ocean-border)] aria-disabled:bg-[var(--his-ocean-bg)] aria-disabled:text-[var(--his-ocean-text-muted)]"
          >
            Trang sau
          </button>
        </nav>
      ) : null}

      <p className="mt-4 border-t border-[var(--his-ocean-border)] pt-3 text-sm text-[var(--his-ocean-text-muted)]">Nguồn: {source}</p>
    </div>
  );
}
