'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createLatestRequest } from '@/lib/latest-request';
import { identityText, isNonFiniteText } from '@/lib/identity-text';
import Link from 'next/link';
import { AppButton, AppTable } from '@his-next/ui-web';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState, mau3EmptyTableCls } from '@/components/Mau3States';

/**
 * Khung duyệt dữ liệu chỉ-đọc, PHÂN TRANG SERVER (dot-62) — BFF trả
 * `{ok, data, total, offset, limit}`; component chỉ xin đúng 1 trang
 * (offset/limit) mỗi lần, không đổ cả danh sách vào bảng.
 * Dùng cho thuốc (300) và hạng mục thu phí (23949 — tuyệt đối không dùng List).
 *
 * QUAN TRỌNG (RSC): mọi prop từ Server Component sang Client Component phải
 * serializable — cột khai bằng TÊN FIELD (không truyền function render).
 * Bấm 1 dòng → trang chi tiết riêng (link), không panel chi tiết inline.
 * Vòng 35 S3 mẫu 3: bảng trắng full chiều rộng, đầu bảng xám
 * nhạt chữ đậm, kẻ dòng mỏng, nút chính xanh phẳng #003087,
 * đếm kết quả/trạng thái trang là chữ thường (không huy hiệu),
 * liên kết Xem dạng nút phụ trắng viền xám đủ 44px. Chỉ trình
 * bày — không đổi API, nghiệp vụ, route hay data-testid.
 * Vòng 22 S4 a11y: nút phân trang nêu trang đích + danh mục
 * (browsePageLabel dùng chung cho tra cứu chẩn đoán/nhóm thu phí),
 * tìm/chuyển trang xong tiêu điểm về dòng đếm kết quả thay vì rơi
 * về đầu trang khi vùng kết quả bị thay bằng trạng thái tải, nút
 * xóa điều kiện ở trạng thái rỗng có nhãn ngữ cảnh + viền
 * focus-visible ocean. Không đổi nghiệp vụ/API/route.
 * Vòng 67 S3 a11y: mọi viền tiêu điểm màu tác giả có
 * Highlight ở forced-colors; vùng kết quả/dòng đếm là đích
 * tiêu điểm chương trình nên dùng viền focus: thật, bấm chuột
 * tìm/phân trang xong vẫn thấy tiêu điểm ở đâu.
 * Vòng 70 S2 mẫu 3: khung gốc/biểu mẫu tìm/vùng kết quả/
 * dòng đếm/hàng nút/phân trang trắng trải hết chiều ngang
 * căn trái, biểu mẫu tìm vạch trái một xanh #003087 bo nhỏ,
 * khung bảng bỏ giới hạn chiều rộng mâu thuẫn với w-full. Chỉ trình
 * bày — không đổi API, nghiệp vụ, route hay data-testid.
 * Vòng 75 S3 a11y: vạch trái biểu mẫu điều kiện lấy Highlight
 * và chữ gợi ý ô nhập lấy GrayText ở forced-colors (ô chọn
 * gỡ lớp placeholder chết), như ChargeFeeBrowse cùng vòng.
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

/**
 * Vòng 52 S3: kẹp trang đang xem vào biên thật theo tổng vừa
 * tải về. Tổng co lại (xóa bản ghi cuối của trang cuối, dữ
 * liệu đổi giữa hai lần tải) mà giữ nguyên số trang cũ thì
 * bảng rỗng hiện "Chưa có dữ liệu/Không tìm thấy" dù tổng
 * còn > 0 và thanh phân trang hiện "trang 3/2". Trang trong
 * biên giữ nguyên; vượt cuối về trang cuối thật; tổng 0,
 * trang/kích thước hỏng về trang 1 (không NaN). Caller chỉ
 * kẹp khi lát trang trả về rỗng — trang có dòng thật không
 * bị đổi lặng lẽ. Dùng chung BaseCrudClient (kể cả lưới
 * clientPaging) và DiagnoseLookup, cùng mẫu browsePageLabel.
 */
export function clampCatalogPage(page: number, total: number, pageSize: number): number {
  const size = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 0;
  const count = Number.isSafeInteger(total) && total > 0 ? total : 0;
  if (size === 0 || count === 0) return 1;
  const current = Number.isFinite(page) ? Math.trunc(page) : 1;
  const lastPage = Math.max(1, Math.ceil(count / size));
  return Math.min(Math.max(1, current), lastPage);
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

// Vòng 35 S3 mẫu 3 (bảng dữ liệu): bảng trắng full chiều rộng,
// đầu bảng xám nhạt #f0f4f5 chữ đậm #1f2a33, kẻ dòng mỏng
// #e5e9ec, nút chính xanh phẳng #003087 (hover #00215c), nút
// phụ trắng viền xám chữ #003087; không màu chuyển, không huy
// hiệu/chip nhiều màu, không bóng đổ trang trí. Dùng ! vì
// globals.css (ngoài phạm vi slice này) còn nhuộm đầu bảng/nút
// chính bằng lớp không phân tầng; khi globals chuyển mẫu 3 thì
// bỏ ! vẫn giữ nguyên hiển thị. Chỉ trình bày — không đổi
// CRUD/phân trang/tìm kiếm/API/data-testid.
// Vòng 36 S5 mẫu 3 (rà lại bảng/form): globals.css còn nhuộm
// thanh cuộn + vòng xoay tải bằng màu ocean và phát sáng bóng
// quanh nút/liên kết khi focus trong bảng — hằng dưới đây ép
// thanh cuộn xám, vòng xoay xanh đậm duy nhất trên viền xám,
// ô dữ liệu chữ #1f2a33 căn giữa dọc (AppTable dùng chung còn
// chữ slate) và tắt bóng focus; biểu mẫu tìm 3 cột ở màn rất
// rộng, nút AppButton bo góc nhỏ khớp lưới CRUD, nút phân trang
// biên dùng chữ phụ trên nền xám nhạt thay mờ opacity. Chỉ
// trình bày — không
// đổi logic dữ liệu/ghi/API/aria/data-testid/đích chạm 44px.
const mau3TableCls =
  'his-crud-table his-crud-scroll w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white text-left shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#1f2a33] [&_thead_th]:font-bold [&_thead_th]:!border-b [&_thead_th]:!border-[#d0d7de] [&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&>div]:!rounded-none [&>div]:!border-0 ![scrollbar-color:#768692_#f0f4f5] [&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de] [&_tbody_td]:!text-[#1f2a33] [&_tbody_td]:align-middle [&_button:focus-visible]:!shadow-none [&_a:focus-visible]:!shadow-none' + ' ' + mau3EmptyTableCls;
const mau3PrimaryBtnCls =
  'min-h-[44px] min-w-[44px] !bg-[#003087] ![background-image:none] !text-white hover:!bg-[#00215c] hover:![background-image:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';
// Vòng 61 S3 a11y: nút phân trang biên aria-disabled lấy
// GrayText ở forced-colors (kèm ! để thắng lớp khóa !text/
// !border hiện có), tránh trông như bấm được khi đang khóa.
const mau3SecondaryBtnCls =
  'min-h-[44px] min-w-[44px] !bg-white ![background-image:none] !text-[#003087] !border !border-[#768692] hover:!bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';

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
    async function fetchPageInner(p: Record<string, string>, pageNum: number) {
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
        // Vòng 52 S3: lát rỗng mà trang vượt cuối thật (tổng đã
        // co lại) thì về trang cuối thật và tải lại đúng trang
        // đó, không hiện rỗng giả/"trang 3/2"; tổng 0 thì về
        // trang 1 với trạng thái rỗng thật, không gọi lại máy chủ.
        const clampedPage = clampCatalogPage(pageNum, pageState.total, pageSize);
        if (pageState.rows.length === 0 && clampedPage !== pageNum) {
          setPage(clampedPage);
          if (pageState.total > 0) {
            await fetchPageInner(p, clampedPage);
            return;
          }
        }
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
    <div className="his-crud mt-4 w-full min-w-0 max-w-none bg-white text-left text-[#1f2a33]" data-testid="server-paged-browse">
      <form
        onSubmit={onSubmit}
        className="flex w-full min-w-0 max-w-none flex-col gap-3 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white p-4 text-left shadow-none"
        role="search"
        aria-label={`Điều kiện tìm kiếm: ${caption}`}
      >
        <p className="w-full min-w-0 max-w-none bg-white text-left text-sm leading-relaxed text-[#425466]">
          Tra cứu chỉ đọc: nhập điều kiện rồi bấm nút tìm kiếm, kết quả phân trang phía máy chủ.
        </p>
        {fields.length > 0 ? (
          <div className="grid w-full min-w-0 max-w-none gap-3 bg-white text-left md:grid-cols-2 xl:grid-cols-3">
            {fields.map((f) => (
              <label key={f.name} className="flex w-full min-w-0 max-w-none flex-col gap-1 bg-white text-left text-sm font-medium text-[#1f2a33]">
                {f.label}
                {f.options ? (
                  <select
                    name={f.name}
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1f2a33] outline-none transition focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] shadow-none sm:text-sm focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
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
                    className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#1f2a33] outline-none transition focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] placeholder:text-[#425466] forced-colors:placeholder:text-[GrayText] shadow-none sm:text-sm focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
                  />
                )}
              </label>
            ))}
          </div>
        ) : null}
        <div className="w-full min-w-0 max-w-none bg-white text-left">
          {/* Vòng 40 S4 a11y: như ChargeFeeBrowse — bỏ loading gốc
              (disabled gỡ tiêu điểm, mờ dưới AA), giữ aria-busy. */}
          <AppButton type="submit" aria-busy={loading || undefined} className={mau3PrimaryBtnCls} aria-label={`${searchLabel} — ${caption}`}>
            {searchLabel}
          </AppButton>
        </div>
      </form>

      {/* Vòng 86 S3 a11y: đích tiêu điểm chương trình thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi tiêu điểm không phải focus-visible (sau bấm chuột), kể cả forced-colors. */}
      <div ref={resultRef} tabIndex={-1} className="mt-4 w-full min-w-0 max-w-none bg-white text-left focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline" data-testid="server-paged-result" aria-busy={loading || undefined}>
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
            <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="mb-2 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words bg-white py-2 text-left text-sm font-semibold tabular-nums text-[#1f2a33] [overflow-wrap:anywhere] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline" data-testid="server-paged-count">
              {total === 0
                ? 'Không tìm thấy dòng dữ liệu nào với điều kiện trên.'
                : `Tìm thấy ${total.toLocaleString('vi-VN')} dòng dữ liệu thật (đang xem trang ${page.toLocaleString('vi-VN')} / ${totalPages.toLocaleString('vi-VN')}).`}
            </p>
            {/* Vòng 17 S4: gợi ý vuốt ngang chỉ hiện trên điện thoại hẹp. */}
            <p className="his-table-hint">
              <span aria-hidden="true">↔</span>
              Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
            </p>
            <div role="region" aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0} className={mau3TableCls}>
            <AppTable
              caption={caption}
              columns={[
                ...columns.map((c) => ({
                  key: c.key,
                  header: c.label,
                  /* Vòng 85 S3 a11y: ô dữ liệu trống dấu gạch kèm sr-only (mẫu vòng 45/71). */
                  render: (row: Row) => cellText(row, c) === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có dữ liệu</span></> : cellText(row, c),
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
                      <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã chi tiết</span></>
                    ) : (
                      <Link prefetch={false}
                        aria-label={`Xem chi tiết ${caption} ${code}`}
                        href={`${detailHrefPrefix}${encodeURIComponent(code)}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-medium text-[#003087] shadow-none transition hover:border-[#003087] hover:bg-[#f0f4f5] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-[#003087]"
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
              <div className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 bg-white text-left">
                <button
                  type="button"
                  // Vòng 60 S3 (a11y, nhãn trong tên WCAG 2.5.3):
                  // tên mở đầu bằng nguyên chữ trên nút, danh mục
                  // để phía sau thay vì chèn vào giữa chữ.
                  aria-label={`Xóa điều kiện tìm và tải lại — ${caption}`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-medium text-[#003087] transition hover:border-[#003087] hover:bg-[#f0f4f5] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-[#003087]"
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
              <nav aria-label={`Phân trang ${caption}`} className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 bg-white text-left" data-testid="server-pagination">
                <AppButton variant="secondary" aria-disabled={page <= 1} className={`${mau3SecondaryBtnCls} aria-disabled:cursor-not-allowed aria-disabled:!border-[#d0d7de] aria-disabled:!bg-[#f0f4f5] aria-disabled:!text-[#425466] aria-disabled:hover:!bg-[#f0f4f5] aria-disabled:forced-colors:!border-[GrayText] aria-disabled:forced-colors:!text-[GrayText]`} aria-label={browsePageLabel('prev', page - 1, caption, page <= 1 ? 'first' : undefined)} onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <span role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center px-1 py-2 text-sm font-semibold tabular-nums text-[#1f2a33]">
                  Trang {page.toLocaleString('vi-VN')} / {totalPages.toLocaleString('vi-VN')} — tổng {total.toLocaleString('vi-VN')} dòng
                </span>
                <AppButton variant="secondary" aria-disabled={page >= totalPages} className={`${mau3SecondaryBtnCls} aria-disabled:cursor-not-allowed aria-disabled:!border-[#d0d7de] aria-disabled:!bg-[#f0f4f5] aria-disabled:!text-[#425466] aria-disabled:hover:!bg-[#f0f4f5] aria-disabled:forced-colors:!border-[GrayText] aria-disabled:forced-colors:!text-[GrayText]`} aria-label={browsePageLabel('next', page + 1, caption, page >= totalPages ? 'last' : undefined)} onClick={() => gotoPage(page + 1)}>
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
