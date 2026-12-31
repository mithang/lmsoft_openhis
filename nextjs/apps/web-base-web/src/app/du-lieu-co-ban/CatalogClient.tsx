'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText, identityText } from '@/lib/identity-text';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState, mau3EmptyTableCls } from '@/components/Mau3States';
import { catalogCellText, type CatalogCellFormat } from '@/lib/catalog-cell-text';
import { extractCatalogRows } from '@/lib/drug-dictionary';

// Vòng 84 S3 (a11y): tiền kiểm đích trả tiêu điểm sau thử tải
// lại — component này sống trong tabpanel ẩn display:none khi
// tab kia đang chọn (DrugFormulationTabs giữ cả hai mounted),
// nên đích còn trong DOM vẫn có thể không nhận được tiêu điểm:
// visibility hidden/collapse, display:none, rect rỗng (tổ tiên
// display:none — computed display của chính phần tử vẫn block)
// hoặc trong cây inert/aria-hidden. Đích không dùng được thì
// bỏ qua ý định cũ, không cướp tiêu điểm khỏi tab đang xem.
function isFocusableTarget(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el?.isConnected) return false;
  const style = getComputedStyle(el);
  if (style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none') return false;
  if (el.getClientRects().length === 0) return false;
  if (el.closest('[inert],[aria-hidden="true"]')) return false;
  return true;
}

// Vòng 87 S3 a11y: ô trống hiện dấu gạch cho mắt nhưng trình
// đọc màn hình đọc rõ "Chưa có…" (mẫu vòng 45/85 S3) thay vì
// ô rỗng/dấu câu bị bỏ qua; chữ thật giữ nguyên.
function EmptyCellText({ text, srText }: { text: string; srText: string }) {
  if (text === '—' || text === '') {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{srText}</span>
      </>
    );
  }
  return <>{text}</>;
}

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
  // Vòng 57 S3 (a11y): nút "Thử lại" tự gỡ khỏi DOM khi bấm
  // (màn lỗi -> đang tải) nên tiêu điểm rơi về body, khác hai
  // nơi đã sửa vòng 24 (FormulationUsageLink/UserDetailClient).
  // Ghi ý định khi thử lại: lỗi lại về vùng lỗi, tải được về ô
  // tìm kiếm; tải đầu không có ý định nên không cướp tiêu điểm.
  const errorRef = useRef<HTMLDivElement>(null);
  const retryFocusRef = useRef(false);
  useEffect(() => {
    if (reloadSeq > 0) retryFocusRef.current = true;
  }, [reloadSeq]);
  useEffect(() => {
    if (!retryFocusRef.current) return;
    if (loadError) {
      retryFocusRef.current = false;
      // Vòng 84 S3: panel đang ẩn (đổi tab lúc tải) thì bỏ qua,
      // giữ tiêu điểm ở tab người dùng đang xem.
      if (!isFocusableTarget(errorRef.current)) {
        /* đích ẩn/inert/aria-hidden: không cướp tiêu điểm */
      } else errorRef.current?.focus();
    } else if (rows !== null) {
      retryFocusRef.current = false;
      if (!isFocusableTarget(searchInputRef.current)) {
        /* đích ẩn/inert/aria-hidden: không cướp tiêu điểm */
      } else searchInputRef.current?.focus();
    }
  }, [rows, loadError]);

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
  // mất tiêu điểm — chuyển về dòng trạng thái trang;
  // trang giữa nút còn dùng được nên giữ nguyên tiêu điểm tại nút.
  function gotoPage(next: number) {
    // Vòng 33 S2: nút biên aria-disabled vẫn bấm được — guard
    // chặn chuyển ngoài biên, tiêu điểm ở lại nút.
    // Vòng 58 S3 (a11y): aria-disabled không phải disabled gốc
    // nên ở forced-colors trình duyệt không tự xám nút biên như
    // nút dùng được, hai trạng thái trông giống nhau; nút biên
    // nay lấy chữ/viền GrayText (màu hệ thống cho điều khiển bị
    // khóa) riêng trong forced-colors, giao diện thường giữ nguyên.
    if (next < 1 || next > totalPages) return;
    setPage(next);
    if (next <= 1 || next >= totalPages) pageStatusRef.current?.focus();
  }
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (loadError) {
    return (
      <div ref={errorRef} tabIndex={-1} role="group" aria-label={`Lỗi tải danh sách: ${caption}`} data-testid={`${testId}-error`} className="w-full min-w-0 max-w-none rounded-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <ErrorState title="Không tải được danh sách" description={loadError} onRetry={() => setReloadSeq((n) => n + 1)} />
        <p className="mt-2 text-sm text-[#4c6272]">Nguồn: {source}</p>
      </div>
    );
  }
  if (rows === null) {
    return (
      <div data-testid={`${testId}-loading`} className="w-full min-w-0 max-w-none">
        <LoadingState label="Đang tải danh sách…" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-none">
      <div className="mb-4 flex w-full flex-wrap items-end gap-2 rounded-sm border border-[#D0D7DE] bg-white p-3 shadow-none sm:p-4">
        <label className="flex min-w-0 grow flex-col gap-1 text-sm font-semibold text-[#212b32]">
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
            className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#212b32] outline-none transition-shadow placeholder:text-[#4c6272] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087]"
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
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#003087] transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      {/* Vòng 37 S2 mẫu 3: ba ô số liệu trắng phẳng viền xám từ dữ liệu thật (khớp lọc / tổng / trang),
          giữ nguyên data-testid + câu tổng số cho kiểm tra cũ. */}
      {/* Vòng 98 S2 mẫu 3: số trên thẻ mực tối #212b32 như họ thẻ
          số liệu người dùng, nhãn nhỏ xanh là điểm nhấn duy nhất —
          không số xanh đặc trùng nhãn. */}
      {/* Vòng 46 S3 (a11y): vùng live chỉ bọc câu tổng số ở thẻ
          đầu — trước đây role status bọc cả ba thẻ số liệu nên mỗi
          ký tự gõ tìm kiếm trình đọc màn hình đọc lại toàn bộ tổng
          quan; nay chỉ đọc câu tổng số khớp/tổng. */}
      <div data-testid={`${testId}-count`} className="mb-3 min-w-0">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Tổng quan danh mục">
          <li className="min-w-0 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Đang khớp</p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#212b32]">{filtered.length}</p>
            <p role="status" aria-live="polite" className="mt-1 text-sm text-[#4c6272]">
              Tổng số: {filtered.length} / {rows.length} dòng
              {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
            </p>
          </li>
          <li className="min-w-0 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Đang hiển thị</p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#212b32]">{pageRows.length}</p>
            <p className="mt-1 text-sm text-[#4c6272]">dòng trên trang hiện tại</p>
          </li>
          <li className="min-w-0 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Trang</p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#212b32]">{safePage} / {totalPages}</p>
            <p className="mt-1 text-sm text-[#4c6272]">theo điều kiện lọc hiện tại</p>
          </li>
        </ul>
      </div>

      <div data-testid={`${testId}-table`} role="region" aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0} className="w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
        <div className={`his-crud-table w-full min-w-0 max-w-none ${mau3EmptyTableCls}`}>
        <AppTable
          caption={caption}
          columns={[
            ...columns.map((c) => ({
              key: c.key,
              header: c.header,
              render: (r: Row) =>
                c.mono ? (
                  <span className="break-all font-mono text-sm"><EmptyCellText text={catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)} srText={`Chưa có dữ liệu: ${c.header}`} /></span>
                ) : (
                  <EmptyCellText text={catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)} srText={`Chưa có dữ liệu: ${c.header}`} />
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
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#003087] transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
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
        <nav aria-label={`Phân trang ${caption}`} className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium text-[#4c6272]" data-testid={`${testId}-pagination`}>
          <span ref={pageStatusRef} tabIndex={-1} role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center rounded-sm px-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">Trang {safePage} / {totalPages} — {filtered.length} dòng.</span>
          <button
            type="button"
            data-testid={`${testId}-prev`}
            aria-label={safePage <= 1 ? `Trang trước — đã ở trang đầu tiên, không có trang trước — ${caption}` : `Trang trước, tới trang ${safePage - 1} — ${caption}`}
            aria-disabled={safePage <= 1}
            onClick={() => gotoPage(safePage - 1)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#003087] transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:border-[#D0D7DE] aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText]"
          >
            Trang trước
          </button>
          <button
            type="button"
            data-testid={`${testId}-next`}
            aria-label={safePage >= totalPages ? `Trang sau — đã ở trang cuối cùng, không có trang sau — ${caption}` : `Trang sau, tới trang ${safePage + 1} — ${caption}`}
            aria-disabled={safePage >= totalPages}
            onClick={() => gotoPage(safePage + 1)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#003087] transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:border-[#D0D7DE] aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText]"
          >
            Trang sau
          </button>
        </nav>
      ) : null}

      <p className="mt-4 border-t border-[#D0D7DE] pt-3 text-sm text-[#4c6272]">Nguồn: {source}</p>
    </div>
  );
}
