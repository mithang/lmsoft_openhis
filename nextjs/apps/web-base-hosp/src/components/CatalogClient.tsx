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
  // dot-1941: chuoi trang dem ('   ') truoc day khong phai '' nen
  // hien o trong thay vi —; ten dem trang hien nguyen van. Trim
  // hien thi/tim kiem, du lieu goc/payload khong doi.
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
    return String(value).trim(); // dot-1950: count chuoi dem (verify dot-1941 residual)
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
    return String(value).trim(); // dot-1950: keys chuoi dem
  }
  return formatCellValue(value, key).trim();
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
    <div>
      {/* dot-2712 (X-21): search landmark + submit native (Enter
          không còn no-op trong div trần), ô tìm controls lưới. */}
      <form
        role="search"
        aria-label={`Tìm kiếm ${caption}`}
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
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
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
      </form>

      <p className="mb-2 text-sm text-slate-600" data-testid={`${testId}-count`} aria-live="polite">{countLabel}</p>

      {loadError ? (
        <div data-testid={`${testId}-error`}>
          <ErrorState title="Không tải được danh sách" description={loadError} />
          <p className="mt-2 text-sm text-slate-600">Nguồn: {source}</p>
        </div>
      ) : rows === null ? (
        <div data-testid={`${testId}-loading`}>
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
        className="overflow-x-auto"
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
              render: (r: Row) =>
                c.mono ? (
                  <span className="break-all font-mono text-[13px]">{cellText(r[c.field ?? c.key], c.format, c.field ?? c.key)}</span>
                ) : (
                  cellText(r[c.field ?? c.key], c.format, c.field ?? c.key)
                ),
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
                        className={`inline-flex min-h-[44px] items-center justify-center rounded-md border px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 ${
                          selectedRow === r ? 'border-teal-600 bg-teal-50' : 'border-slate-300'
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
            const k = rowKeyFields.map((f) => identityText(row[f])).join('|'); // dot-2062: rac -> '' roi fallback String(i)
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
        <nav aria-label={`Phân trang ${caption}`} className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600" data-testid={`${testId}-pagination`}>
          <span>Trang {safePage} / {totalPages} — {filtered.length} dòng.</span>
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
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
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
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
          >
            Trang sau
          </button>
        </nav>
      ) : null}

      <p className="mt-4 text-sm text-slate-600">Nguồn: {source}</p>
        </>
      )}
    </div>
  );
}
