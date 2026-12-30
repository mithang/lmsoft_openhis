'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createLatestRequest } from '@/lib/latest-request';
import { identityText, isNonFiniteText } from '@/lib/identity-text';
import Link from 'next/link';
import { AppButton, AppTable, ErrorState, LoadingState } from '@his-next/ui-web';

/**
 * Khung duyệt dữ liệu chỉ-đọc, PHÂN TRANG SERVER (dot-62) — BFF trả
 * `{ok, data, total, offset, limit}`; component chỉ xin đúng 1 trang
 * (offset/limit) mỗi lần, không đổ cả danh sách vào bảng.
 * Dùng cho thuốc (300) và hạng mục thu phí (23949 — tuyệt đối không dùng List).
 *
 * QUAN TRỌNG (RSC): mọi prop từ Server Component sang Client Component phải
 * serializable — cột khai bằng TÊN FIELD (không truyền function render).
 * Bấm 1 dòng → trang chi tiết riêng (link), không panel chi tiết inline.
 * Vòng 21 S3 premium ocean (senior tự duyệt, mẫu tra cứu HIS/EMR):
 * thẻ điều kiện tìm vạch gradient + gợi ý chỉ đọc, huy hiệu đếm vạch
 * nhấn, liên kết Xem dạng nút viền ocean đủ 44px. Chỉ trình bày —
 * không đổi API, nghiệp vụ, route hay data-testid.
 * Vòng 22 S4 a11y: nút phân trang nêu trang đích + danh mục
 * (browsePageLabel dùng chung cho tra cứu chẩn đoán/nhóm thu phí),
 * tìm/chuyển trang xong tiêu điểm về dòng đếm kết quả thay vì rơi
 * về đầu trang khi vùng kết quả bị thay bằng trạng thái tải, nút
 * xóa điều kiện ở trạng thái rỗng có nhãn ngữ cảnh + viền
 * focus-visible ocean. Không đổi nghiệp vụ/API/route.
 */

/**
 * Nhãn nút phân trang nêu trang đích và ngữ cảnh danh mục, bắt
 * đầu đúng chữ nhìn thấy (Label in Name): "Trang trước, tới
 * trang 2 — Hạng mục thu phí nhóm 04". Trang đích kẹp tối thiểu
 * 1, ngữ cảnh trống lùi "danh mục" để nhãn không cụt.
 */
export function browsePageLabel(
  direction: 'prev' | 'next',
  targetPage: number,
  context: string,
  boundary?: 'first' | 'last',
): string {
  const ctx = context.trim() || 'danh mục';
  // Vòng 33 S2: nút biên nay aria-disabled (vẫn nhận tiêu điểm)
  // nên nhãn phải nói rõ đã ở đầu/cuối thay vì nêu trang đích
  // không tồn tại ("tới trang 1" khi đang ở trang 1).
  if (boundary === 'first')
    return `Trang trước — đã ở trang đầu tiên, không có trang trước — ${ctx}`;
  if (boundary === 'last')
    return `Trang sau — đã ở trang cuối cùng, không có trang sau — ${ctx}`;
  const target = Number.isFinite(targetPage) ? Math.max(1, Math.trunc(targetPage)) : 1;
  return `${direction === 'prev' ? 'Trang trước' : 'Trang sau'}, tới trang ${target.toLocaleString('vi-VN')} — ${ctx}`;
}

export interface BrowseField {
  name: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date';
  options?: { value: string; label: string }[];
}

/** Một cột — chỉ lấy giá trị từ field của dòng, không function. */
export interface BrowseCell {
  key: string;
  label: string;
  field?: string;
  /** Nhiều field nối bằng " / ". */
  fields?: string[];
  /** Ánh xạ giá trị thô → nhãn hiển thị. */
  map?: Record<string, string>;
}

export interface ServerPagedBrowseProps {
  /** BFF route GET (vd /api/danh-muc/thuoc). */
  apiPath: string;
  /** Param mặc định lúc mở trang. */
  defaultParams: Record<string, string>;
  fields: BrowseField[];
  columns: BrowseCell[];
  /** Field làm key dòng + làm mã chi tiết (vd ypCode / sfxmCode). */
  rowKeyField: string;
  /** Tiền tố link chi tiết (vd /danh-muc-thuoc/ — cộng mã đã encode). */
  detailHrefPrefix: string;
  /** Số dòng/trang (mặc định 15). */
  pageSize?: number;
  caption: string;
  emptyTitle: string;
  emptyDescription: string;
  searchLabel: string;
}

type Row = Record<string, unknown>;

function fmt(v: unknown): string {
  // dot-2049: object/bool/trắng không hiện '[object Object]'/'true' thô.
  // dot-2054: fmt là nền mã chi tiết/khóa map/key dòng nên bool/
  // object/mảng/không hữu hạn -> '—' như thiếu (không 'Có'/JSON
  // làm mã link), chuỗi trim đệm như dot-1953.
  return identityText(v) || '—';
}

/** dot-2054: ô hiển thị guard trước formatCellValue dùng chung
 * (dot-2057 dùng chung cũng guard object/trắng/Infinity): bool, scalar
 * thật qua format gốc, rác -> '—'. */
function cellScalar(v: unknown, field: string): string {
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (typeof v === 'number') return Number.isFinite(v) ? formatCellValue(v, field) : '—';
  if (typeof v === 'string') {
    const t = v.trim();
    return t === '' || isNonFiniteText(t) ? '—' : formatCellValue(t, field);
  }
  return '—';
}

function cellText(row: Row, cell: BrowseCell): string {
  // dot-439: ngày/tiền/trạng thái qua formatCellValue theo khóa cột
  // (trước hiện giá thô 1500.5); map tra trên giá trị thô trước khi định dạng.
  if (cell.fields && cell.fields.length > 0) {
    const parts = cell.fields.map((f) => cellScalar(row[f], f)).filter((p) => p !== '—');
    return parts.length > 0 ? parts.join(' / ') : '—';
  }
  if (!cell.field) return '—';
  const raw = fmt(row[cell.field]).trim(); // dot-1953: khóa map trim đệm trắng như valueLabels dot-1925
  if (cell.map && raw !== '—' && cell.map[raw] !== undefined) return cell.map[raw];
  // dot-2054: cột khai map mã (zt 1/0) mà giá trị bool/object/
  // mảng/không hữu hạn là rác -> '—', không Có/JSON giả.
  if (cell.map && typeof row[cell.field] !== 'string' && typeof row[cell.field] !== 'number')
    return '—';
  return cellScalar(row[cell.field], cell.field);
}

/** dot-2107: total thuốc/hạng mục phí BFF zod int().nonnegative()
 * (manage-api Medicine/ChargeItemPageSchema) — số lẻ/1e21 không
 * trunc thành tổng bịa, lùi số dòng object thật như mẫu dot-2106.
 *
 * dot-2173 (partial-fix126, residual verify165): mẫu lọc-dòng/
 * fallback-total/Math.max cũ chưa theo fail-closed dot-2163..2172
 * (usersPageState base-web dot-2169) — dòng rác bị lọc thành
 * thiếu/rỗng giả, data không phải mảng thành rỗng giả, total hỏng
 * lùi rows.length và total < dòng thật bị Math.max nâng thành
 * tổng giả khi BFF lạ. Đối chiếu spec: BFF GET /api/danh-muc/thuoc
 * + /api/danh-muc/hang-muc-thu-phi ok:true luôn trả data=page.rows
 * (manage-api Medicine/ChargeItemPageSchema: rows qua typedRows
 * là mảng dòng object, total zod int().nonnegative()) và .NET gốc
 * SysMedicineService.GetMedicinePage/ChargeItemService.
 * GetChargeItemPage trả PageResponseRow<List<VO>> {rows: lát
 * trang, total: int đếm toàn bộ khớp} nên total >= rows.length
 * luôn đúng, []+total:0 là rỗng thật và []+total>0 là trang vượt
 * cuối hợp lệ. Nay lệch spec -> null để caller hiện lỗi tường
 * minh, không lọc/fallback lặng; payload đúng spec (kể cả rỗng
 * thật/trang vượt cuối) giữ nguyên. */
export function browsePageState(
  data: unknown,
  total: unknown,
): { rows: Row[]; total: number } | null {
  if (!Array.isArray(data)) return null;
  const rows: Row[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    rows.push(row as Row);
  }
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {
    return null;
  }
  if (total < rows.length) return null;
  return { rows, total };
}

export function ServerPagedBrowse({
  apiPath,
  defaultParams,
  fields,
  columns,
  rowKeyField,
  detailHrefPrefix,
  pageSize = 15,
  caption,
  emptyTitle,
  emptyDescription,
  searchLabel,
}: ServerPagedBrowseProps) {
  const [params, setParams] = useState<Record<string, string>>(defaultParams);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  // dot-1945: latest-wins như BaseCrudClient dot-1938 — tìm/
  // phân trang nhanh (Enter trong ô tìm vẫn submit được khi
  // nút đang loading) thì response cũ về sau không ghi đè
  // trang mới, không tắt loading sớm, lỗi cũ không che kết quả mới.
  const loadReq = useRef(createLatestRequest());
  // Vòng 22 S4: tìm/chuyển trang thay vùng kết quả bằng trạng
  // thái tải nên nút đang giữ tiêu điểm bị gỡ khỏi DOM, tiêu
  // điểm rơi về đầu trang. Ghi nhớ thao tác của người dùng để
  // khi tải xong đưa tiêu điểm về dòng đếm kết quả (lỗi thì về
  // vùng kết quả chứa nút thử lại); tải lần đầu không cướp
  // tiêu điểm.
  const pendingResultFocusRef = useRef(false);
  const countRef = useRef<HTMLParagraphElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (loading || !pendingResultFocusRef.current) return;
    pendingResultFocusRef.current = false;
    (countRef.current ?? resultRef.current)?.focus();
  }, [loading]);

  const fetchPage = useCallback(
    async (p: Record<string, string>, pageNum: number) => {
      const token = loadReq.current.begin();
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '')),
          offset: String((pageNum - 1) * pageSize),
          limit: String(pageSize),
        });
        const res = await fetch(`${apiPath}?${qs.toString()}`);
        const json = (await res.json()) as {
          ok: boolean;
          data?: Row[];
          total?: number;
          error?: string;
        };
        // dot-2054: error object không '[object Object]'.
        // dot-2173: payload lệch spec BFF/.NET là lỗi tường minh,
        // không lọc dòng/fallback tổng thành rỗng/thiếu/tổng giả.
        if (!res.ok || json.ok !== true)
          throw new Error(
            typeof json.error === 'string' && json.error.trim()
              ? json.error.trim()
              : `Tải dữ liệu thất bại (HTTP ${res.status})`,
          );
        if (!loadReq.current.isLatest(token)) return;
        const pageState = browsePageState(json.data, json.total);
        if (!pageState) throw new Error('Dữ liệu danh mục trả về không đúng định dạng');
        setRows(pageState.rows);
        setTotal(pageState.total);
      } catch (e) {
        if (!loadReq.current.isLatest(token)) return;
        setRows(null);
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      } finally {
        if (loadReq.current.isLatest(token)) setLoading(false);
      }
    },
    [apiPath, pageSize],
  );

  useEffect(() => {
    void fetchPage(defaultParams, 1);
    // Chỉ tải 1 lần lúc mở trang với param mặc định.
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    pendingResultFocusRef.current = true;
    setPage(1);
    void fetchPage(params, 1);
  }

  function gotoPage(next: number) {
    // Vòng 33 S2: nút biên aria-disabled vẫn bấm được — guard
    // chặn chuyển ngoài biên, tiêu điểm ở lại nút.
    if (next < 1 || next > totalPages) return;
    pendingResultFocusRef.current = true;
    setPage(next);
    void fetchPage(params, next);
  }

  return (
    <div className="his-crud mt-4" data-testid="server-paged-browse">
      <form
        onSubmit={onSubmit}
        className="relative flex flex-col gap-4 overflow-hidden rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
        role="search"
        aria-label={`Điều kiện tìm kiếm: ${caption}`}
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <p className="text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
          Tra cứu chỉ đọc: nhập điều kiện rồi bấm nút tìm kiếm, kết quả phân trang phía máy chủ.
        </p>
        {fields.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map((f) => (
              <label key={f.name} className="flex min-w-0 flex-col gap-1 text-sm font-medium text-[var(--his-ocean-text)]">
                {f.label}
                {f.options ? (
                  <select
                    name={f.name}
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    className="min-h-[44px] w-full min-w-0 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none transition focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)] placeholder:text-[var(--his-ocean-text-muted)]"
                  >
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    name={f.name}
                    autoComplete="off"
                    enterKeyHint="search"
                    type={f.type === 'date' ? 'date' : 'text'}
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    placeholder={f.placeholder}
                    className="min-h-[44px] w-full min-w-0 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none transition focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)] placeholder:text-[var(--his-ocean-text-muted)]"
                  />
                )}
              </label>
            ))}
          </div>
        ) : null}
        <div>
          <AppButton type="submit" loading={loading} aria-label={`${searchLabel} — ${caption}`}>
            {searchLabel}
          </AppButton>
        </div>
      </form>

      <div ref={resultRef} tabIndex={-1} className="mt-4 min-w-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]" data-testid="server-paged-result" aria-busy={loading || undefined}>
        {loading ? (
          <LoadingState label="Đang tải dữ liệu thật từ API gốc…" />
        ) : error ? (
          <ErrorState
            title="Không tải được dữ liệu"
            description={error}
            onRetry={() => { pendingResultFocusRef.current = true; void fetchPage(params, page); }}
          />
        ) : (
          <>
            <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="mb-2 inline-flex min-h-[44px] max-w-full items-center break-words rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] border-l-4 border-l-[var(--his-ocean-primary)] px-4 py-2 text-sm font-semibold tabular-nums text-[var(--his-ocean-header)] [overflow-wrap:anywhere] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]" data-testid="server-paged-count">
              {total === 0
                ? 'Không tìm thấy dòng dữ liệu nào với điều kiện trên.'
                : `Tìm thấy ${total.toLocaleString('vi-VN')} dòng dữ liệu thật (đang xem trang ${page.toLocaleString('vi-VN')} / ${totalPages.toLocaleString('vi-VN')}).`}
            </p>
            {/* Vòng 17 S4: gợi ý vuốt ngang chỉ hiện trên điện thoại hẹp. */}
            <p className="his-table-hint">
              <span aria-hidden="true">↔</span>
              Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
            </p>
            <div role="region" aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0} className="his-crud-table his-crud-scroll max-w-full overflow-x-auto focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
            <AppTable
              caption={caption}
              columns={[
                ...columns.map((c) => ({
                  key: c.key,
                  header: c.label,
                  render: (row: Row) => cellText(row, c),
                })),
                {
                  key: '__detail',
                  header: 'Chi tiết',
                  render: (row: Row) => {
                    // dot-1953: mã chi tiết đệm trắng trim trước
                    // khi vào URL — " 20240613 " lookup exact ở
                    // trang chi tiết khớp sai/404; toàn trắng = không mã.
                    const code = fmt(row[rowKeyField]).trim();
                    return !code || code === '—' ? (
                      '—'
                    ) : (
                      <Link prefetch={false}
                        aria-label={`Xem chi tiết ${caption} ${code}`}
                        href={`${detailHrefPrefix}${encodeURIComponent(code)}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-primary)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)]"
                      >
                        Xem
                      </Link>
                    );
                  },
                },
              ]}
              rows={rows ?? []}
              getRowKey={(row, i) => `${fmt(row[rowKeyField])}-${i}`}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
            />
            </div>
            {total === 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label={`Xóa điều kiện tìm ${caption} và tải lại`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--his-ocean-header)] transition hover:border-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)]"
                  onClick={() => {
                    pendingResultFocusRef.current = true;
                    setParams(defaultParams);
                    setPage(1);
                    void fetchPage(defaultParams, 1);
                  }}
                >
                  Xóa điều kiện tìm và tải lại
                </button>
              </div>
            ) : null}
            {totalPages > 1 ? (
              <nav aria-label={`Phân trang ${caption}`} className="mt-3 flex flex-wrap items-center gap-2" data-testid="server-pagination">
                <AppButton variant="secondary" aria-disabled={page <= 1} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-label={browsePageLabel('prev', page - 1, caption, page <= 1 ? 'first' : undefined)} onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <span role="status" aria-live="polite" aria-current="page" className="inline-flex min-h-[44px] items-center rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-2 text-sm font-semibold tabular-nums text-[var(--his-ocean-header)]">
                  Trang {page.toLocaleString('vi-VN')} / {totalPages.toLocaleString('vi-VN')} — tổng {total.toLocaleString('vi-VN')} dòng
                </span>
                <AppButton variant="secondary" aria-disabled={page >= totalPages} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-label={browsePageLabel('next', page + 1, caption, page >= totalPages ? 'last' : undefined)} onClick={() => gotoPage(page + 1)}>
                  Trang sau
                </AppButton>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
