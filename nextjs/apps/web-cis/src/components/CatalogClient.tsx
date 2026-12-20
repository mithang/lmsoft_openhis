'use client';

import { useEffect, useMemo, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { foldSearchText, formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { collapseSearchWhitespace, errorText, firstNonBlank, normalizeTestId } from '@/lib/text-normalize';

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

/**
 * Text 1 ô danh mục (dot-1563): chuỗi đệm trim trước khi format để
 * zt ' 1 ' vẫn khớp nhãn trạng thái của formatCellValue (trước đây
 * hiện thô ' 1 ' không nhãn, trái ztLabel dot-1535/1548), chuỗi
 * chỉ-khoảng-trắng hiện '—' như rỗng thay vì ô trắng.
 */
export function catalogCellText(value: unknown, format: CatalogColumn['format'], key?: string): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') {
    value = value.trim();
    if (value === '') return '—';
  }
  // dot-1607: số không hữu hạn hiện '—' như displayText.
  if (typeof value === 'number' && !Number.isFinite(value)) return '—';
  // dot-1652: boolean ở cột count/keys từng hiện 'true'/'false'
  // tiếng Anh như displayText trước dot-1640.
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (format === 'count') {
    if (typeof value === 'object') return `${Object.keys(value as Record<string, unknown>).length} mục`;
    return String(value);
  }
  if (format === 'keys') {
    if (typeof value === 'object') {
      // dot-1607: key trắng/đệm bỏ/trim — join không ra đoạn trống ', ,'.
      const keys = Object.keys(value as Record<string, unknown>)
        .map((k) => k.trim())
        .filter((k) => k !== '');
      if (keys.length === 0) return '—';
      const joined = keys.join(', ');
      // dot-2044: cắt 150 ký tự trước đây chỉ có '…' không biết còn
      // bao nhiêu mục bị giấu — gắn tổng số mục để không cắt im lặng.
      return joined.length > 150
        ? `${joined.slice(0, 150)}… (tổng ${keys.length} mục)`
        : joined;
    }
    return String(value);
  }
  // dot-1631: object ở cột text hiện '[object Object]'; mảng vô
  // hướng nối ', ', object coi như thiếu (count/keys xử lý riêng trên).
  if (Array.isArray(value)) {
    const parts = value
      .filter(
        (x) =>
          x !== null &&
          x !== undefined &&
          typeof x !== 'object' &&
          !(typeof x === 'number' && !Number.isFinite(x)),
      )
      .map((x) => (typeof x === 'boolean' ? (x ? 'Có' : 'Không') : String(x).trim()))
      .filter((x) => x !== '');
    return parts.length > 0 ? parts.join(', ') : '—';
  }
  if (typeof value === 'object') return '—';
  return formatCellValue(value, key);
}

/**
 * Khóa dòng bảng danh mục (dot-1563): trim từng field khóa để mã đệm
 * ' KS01 '/'KS01' không thành 2 khóa khác nhau cho cùng một dòng, và
 * khóa chỉ-khoảng-trắng lùi về chỉ số dòng như khóa rỗng (trước đây
 * '   ' truthy nên nhiều dòng không mã trùng khóa trắng).
 */
export function catalogRowKey(row: Row, rowKeyFields: string[], index: number): string {
  // dot-1631: field khóa là object thành '[object Object]' trùng khóa
  // mọi dòng; chỉ vô hướng mới làm khóa, còn lại lùi chỉ số.
  const k = rowKeyFields
    .map((f) => {
      const v = row[f];
      // dot-1662: khóa boolean/NaN/Infinity thành 'true'/'NaN'
      // trùng mọi dòng sai kiểu; chỉ chuỗi/số hữu hạn mới là mã.
      return typeof v === 'string' ||
        (typeof v === 'number' && Number.isFinite(v))
        ? String(v).trim()
        : '';
    })
    .join('|');
  return k.replace(/\|+$/, '') || String(index);
}

/**
 * Khóa duy nhất cho từng dòng trong 1 trang (dot-1795, verify
 * dot-1767 §4): select testid cũ dùng indexOf trên pageRows nên cùng
 * 1 tham chiếu object xuất hiện 2 lần (hoặc 2 dòng trùng mã khóa)
 * ra trùng testid/khóa React. Nay khóa gốc trùng nhau được thêm
 * hậu tố vị trí dòng; khóa không trùng giữ nguyên như cũ.
 */
export function catalogUniqueRowKeys(rows: Row[], rowKeyFields: string[]): string[] {
  const bases = rows.map((r, i) => catalogRowKey(r, rowKeyFields, i));
  const counts = new Map<string, number>();
  for (const b of bases) counts.set(b, (counts.get(b) ?? 0) + 1);
  const used = new Set<string>();
  return bases.map((b, i) => {
    // Hậu tố vị trí cho khóa trùng; lặp lại nếu hậu tố vẫn va khóa
    // gốc của dòng khác (vd ['KS01','KS01','KS01-0']).
    let key = (counts.get(b) ?? 0) > 1 ? `${b}-${i}` : b;
    while (used.has(key)) key = `${key}-${i}`;
    used.add(key);
    return key;
  });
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
}) {
  // dot-1756: testId đệm/khoảng trắng từng ra data-testid có dấu
  // cách không khớp selector; chuẩn hoá một lần cho mọi testid con.
  const safeTestId = normalizeTestId(testId, 'catalog');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  // dot-1958: lỗi tải từng không có đường thử lại (ErrorState không
  // onRetry như UsersClient) — phải tải lại cả trang; nonce tăng để
  // effect chạy lại, guard cancelled cũ vẫn chống response muộn.
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    setLoadError(null);
    setPage(1);
    setQuery('');
    // dot-1662: slug chứa '/'/'?' từng đổi endpoint BFF được gọi.
    fetch(`/api/danh-muc/${encodeURIComponent(slug.trim())}`, { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) {
          throw new Error(
            errorText(
              r.status === 401 ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.' : `Không tải được dữ liệu (HTTP ${r.status})`,
              body?.error,
            ),
          );
        }
        if (!Array.isArray(body.data)) throw new Error('máy chủ trả dữ liệu không phải danh sách.');
        // dot-1640: phần tử null/vô hướng trong mảng từng vỡ lọc/
        // render/khóa dòng; chỉ dòng object mới là dòng danh mục.
        if (!cancelled)
          setRows(
            (body.data as unknown[]).filter(
              (r): r is Row => r !== null && typeof r === 'object' && !Array.isArray(r),
            ),
          );
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [slug, reloadNonce]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    // dot-1619: gộp khoảng trắng liên tiếp hai phía — từ khóa 2 dấu
    // cách từng trượt dòng 1 dấu cách như các tìm kiếm dot-1607.
    const q = collapseSearchWhitespace(foldSearchText(query.trim()));
    if (!q) return rows;
    // dot-1652: khớp từng field — nối chuỗi khớp giả qua ranh giới
    // field, và ô thiếu hiện '—' từng khớp từ khóa '—' mọi dòng.
    return rows.filter((r) =>
      searchKeys.some((k) => {
        const cell = catalogCellText(r[k], 'text');
        return (
          cell !== '—' &&
          collapseSearchWhitespace(foldSearchText(cell)).includes(q)
        );
      }),
    );
  }, [rows, query, searchKeys]);

  // dot-1619: pageSize thập phân/NaN/<=0 từ prop từng làm slice lệch.
  const safePageSize = Number.isFinite(pageSize)
    ? Math.min(100, Math.max(1, Math.trunc(pageSize)))
    : 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / safePageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageRows = filtered.slice((safePage - 1) * safePageSize, safePage * safePageSize);
  // dot-1795: bọc dòng kèm chỉ số trang + khóa duy nhất — AppTable
  // render không truyền index, indexOf trùng khi cùng tham chiếu.
  const pageKeys = catalogUniqueRowKeys(pageRows, rowKeyFields);
  const indexedRows = pageRows.map((row, index) => ({ row, index }));

  if (loadError) {
    return (
      <div data-testid={`${safeTestId}-error`}>
        <ErrorState
          title="Không tải được danh sách"
          description={loadError}
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
        <p className="mt-2 text-sm text-slate-600">Nguồn: {source}</p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid={`${safeTestId}-loading`}>
        <LoadingState label="Đang tải danh sách…" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          {searchPlaceholder}
          <input
            name="keyword"
            aria-label={searchPlaceholder}
            data-testid={`${safeTestId}-search`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
      </div>

      <p className="mb-2 text-sm text-slate-600" data-testid={`${safeTestId}-count`}>
        Tổng số: {filtered.length} / {rows.length} dòng
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid={`${safeTestId}-table`}>
        <AppTable
          caption={caption}
          columns={[
            ...columns.map((c, ci) => ({
              // dot-1756: 2 cột trùng key từng trùng khóa React/AppTable.
              key: `${c.key}-${ci}`,
              header: c.header,
              render: (r: { row: Row; index: number }) =>
                c.mono ? (
                  <span className="break-all font-mono text-[13px]">{catalogCellText(r.row[c.field ?? c.key], c.format, c.field ?? c.key)}</span>
                ) : (
                  catalogCellText(r.row[c.field ?? c.key], c.format, c.field ?? c.key)
                ),
            })),
            ...(onSelectRow
              ? [
                  {
                    // dot-1767 (verify dot-1756 §4): khóa cột select
                    // không trùng cột dữ liệu key '__select' (cột dữ
                    // liệu luôn có hậu tố -<ci>), testid theo vị trí
                    // dòng thật thay 0 cố định (dòng không khóa từng
                    // đều ra select-0 trùng nhau).
                    key: '__select-action',
                    header: '',
                    render: (r: { row: Row; index: number }) => (
                      <button
                        type="button"
                        data-testid={`${safeTestId}-select-${normalizeTestId(pageKeys[r.index], 'row')}`}
                        onClick={() => onSelectRow(r.row)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
                      >
                        {selectLabel}
                      </button>
                    ),
                  },
                ]
              : []),
          ]}
          rows={indexedRows}
          getRowKey={(r) => pageKeys[r.index]}
          emptyTitle={
            query.trim()
              ? 'Không tìm thấy dòng nào'
              : firstNonBlank(emptyTitle) || 'Chưa có dữ liệu'
          }
          emptyDescription={
            query.trim()
              ? 'Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
              : firstNonBlank(emptyDescription) || 'Danh sách hiện đang trống.'
          }
        />
      </div>

      {totalPages > 1 ? (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600" data-testid={`${safeTestId}-pagination`}>
          Trang {safePage} / {totalPages} — {filtered.length} dòng.
          <button
            type="button"
            data-testid={`${safeTestId}-prev`}
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
          >
            Trang trước
          </button>
          <button
            type="button"
            data-testid={`${safeTestId}-next`}
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
          >
            Trang sau
          </button>
        </p>
      ) : null}

      <p className="mt-4 text-sm text-slate-600">Nguồn: {source}</p>
    </div>
  );
}
