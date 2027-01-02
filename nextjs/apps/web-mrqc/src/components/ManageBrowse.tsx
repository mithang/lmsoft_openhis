'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import { AppButton, AppTable, LoadingState } from '@his-next/ui-web';
import { distinctFilterOptions, filterRows } from '@/lib/browse-filter';
import { objectRows } from '@/lib/code-match';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

/**
 * Khung duyệt dữ liệu chỉ-đọc từ WebAPI.Manage (dot-60) — dùng chung cho
 * các trang duyệt chỉ-đọc của MRQC (bệnh nhân trung tâm, chẩn đoán, y
 * lệnh, cận lâm sàng, cây/loại/mẫu bệnh án, hộp tin nhắn, nhóm/tab thông
 * báo, xem trước hồ sơ): form tìm kiếm (đúng tên field gốc) + bảng + chi
 * tiết dòng chọn + phân trang client 5 dòng/trang trên dữ liệu đã tải.
 * Đủ 4 trạng thái: loading / empty / error / success. Không nút ghi.
 * dot-1624: bỏ khẳng định cũ "5 trang / dữ liệu demo ít" trong phần giới
 * thiệu này — số trang dùng chung và lượng dữ liệu do dữ liệu thật quyết
 * định, không phải hằng số của khung.
 * dot-1608: phản hồi về muộn không ghi đè lần tìm mới; đếm khi lọc
 * client-side ghi khớp/tổng đã tải; đổi bộ lọc đóng chi tiết dòng cũ.
 *
 * QUAN TRỌNG (RSC): mọi prop từ Server Component sang Client Component phải
 * serializable — cột/chi tiết khai bằng TÊN FIELD (không truyền function
 * render/getRowKey). Next.js cấm truyền function qua ranh giới server/client.
 */

export interface BrowseField {
  name: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date';
  /** MRQC r68 S2: ô mã định danh (số nhập viện/mã khám) — tắt tự
   * viết hoa/tự sửa/chấm chính tả mobile như ô mã trực tiếp. */
  code?: boolean;
  options?: { value: string; label: string }[];
}

/** Một cột/dòng chi tiết — chỉ lấy giá trị từ field của dòng, không function. */
export interface BrowseCell {
  /** key hiển thị (duy nhất trong danh sách). */
  key: string;
  /** Nhãn cột / nhãn chi tiết. */
  label: string;
  /** Một field (vd Yzmc). */
  field?: string;
  /** Nhiều field nối bằng " / " (vd [BedCode, BedName]). */
  fields?: string[];
  /** Ánh xạ giá trị thô → nhãn hiển thị (vd {1: "Gốc"}). */
  map?: Record<string, string>;
  /** Thụt lề + tiền tố "↳" khi field này khác "1" (dùng cho cây: con thụt vào). */
  indentIfNotRoot?: string;
}

export interface ManageBrowseProps {
  /** BFF route GET (vd /api/qc/chan-doan). */
  apiPath: string;
  /** Param mặc định lúc mở trang (lấy từ probe). */
  defaultParams: Record<string, string>;
  fields: BrowseField[];
  columns: BrowseCell[];
  details: BrowseCell[];
  /** Field làm key dòng (vd ["Zyh"] hoặc ["Xmdm","Kssj"]). */
  rowKeyFields: string[];
  caption: string;
  emptyTitle: string;
  emptyDescription: string;
  searchLabel: string;
  /**
   * (dot-83, tùy chọn) Tìm kiếm client-side trên dữ liệu ĐÃ tải: chuỗi con
   * không phân biệt hoa/thường trong các field này. Không gọi lại BFF.
   */
  clientSearchFields?: string[];
  /** Nhãn ô tìm kiếm client-side (mặc định "Tìm kiếm"). */
  clientSearchLabel?: string;
  /**
   * (dot-83, tùy chọn) Lọc đúng bằng client-side trên 1 field: options suy từ
   * giá trị distinct trong dữ liệu đã tải (nhãn từ labelField). Không gọi lại BFF.
   */
  clientFilter?: { field: string; labelField?: string; label: string; allLabel?: string };
  /**
   * (vòng 18 S5, tùy chọn) Link trong chi tiết dòng đã chọn, dựng từ
   * field của dòng (cấu hình serializable): params = query param ←
   * field; thiếu/rỗng bất kỳ requireFields nào thì không hiện link.
   */
  detailLink?: {
    label: string;
    basePath: string;
    params: Readonly<Record<string, string>>;
    requireFields: readonly string[];
    hash?: string;
  };
}

type Row = Record<string, unknown>;

const PAGE_SIZE = 5;

function fmt(v: unknown, key?: string): string {
  return formatCellValue(v, key);
}
function rawFmt(v: unknown): string {
  // dot-2056: rawFmt là nền rowKey — object/mảng/bool/Infinity/trắng
  // trước đây thành '[object Object]'/'1'/'true'/'Infinity' làm khóa
  // dòng giả trùng nhau; nay chỉ scalar thật, rác -> '—' (rowKey lùi index).
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '—';
}

// MRQC r62 S2: ô bảng/chi tiết qua nameLabel thay fmt() trần —
// formatCellValue trả chuỗi thật nguyên văn nên đệm khoảng trắng
// (cột char) lọt ra ô và mã đệm (" 1 ") trượt bảng map, hiện mã
// trần thay nhãn; rỗng/sai kiểu (fmt trả "—") hiện fallback tiếng
// Việt có dấu suy từ nhãn cột, mã lạ giữ nguyên mã đã trim.
function nameLabel(v: unknown, fallback: string, key?: string): string {
  const text = fmt(v, key).trim();
  // MRQC r71 S2: gạch ngắn trần "-" cũng là placeholder như
  // vòng 64–67, không hiện gạch thay fallback theo nhãn cột.
  return text === '—' || text === '-' || text === '' ? fallback : text;
}

function cellFallback(cell: BrowseCell): string {
  const label = cell.label.trim();
  return label ? `(không rõ ${label.charAt(0).toLowerCase()}${label.slice(1)})` : '(không rõ thông tin)';
}

function cellText(row: Row, cell: BrowseCell): string {
  let s: string;
  if (cell.fields && cell.fields.length > 0) {
    const parts = cell.fields.map((f) => nameLabel(row[f], '', f)).filter((p) => p !== '');
    s = parts.join(' / ');
  } else if (cell.field) {
    s = nameLabel(row[cell.field], '', cell.field);
  } else {
    s = '';
  }
  if (cell.map && s) s = cell.map[s] ?? s;
  return s || cellFallback(cell);
}

// MRQC r4 S3: ô trống dấu gạch trần bị trình đọc màn hình đọc là
// "gạch ngang" hoặc bỏ qua — hiện gạch cho mắt, chữ cho trình đọc;
// mũi tên thụt lề chỉ trang trí.
function cellValueNode(s: string): ReactNode {
  // MRQC r29 S2: ô bảng trước đây trả chuỗi thô — chuỗi liền dài
  // (tiêu đề/mã/email) ép bảng phình, đẩy cột Chi tiết ra ngoài
  // màn mobile; chi tiết dòng đã ngắt từ trước, ô bảng thì chưa.
  return s === '—' ? (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Không có dữ liệu</span>
    </>
  ) : (
    <span className="break-words [overflow-wrap:anywhere]">{s}</span>
  );
}

function cellNode(row: Row, cell: BrowseCell): ReactNode {
  const s = cellText(row, cell);
  if (cell.indentIfNotRoot && rawFmt(row[cell.indentIfNotRoot]) !== '1') { // dot-2056: mảng ['1'] không còn khớp giả
    return (
      <span style={{ paddingLeft: 16 }}>
        <span aria-hidden="true">↳ </span>
        {cellValueNode(s)}
      </span>
    );
  }
  return cellValueNode(s);
}

export function ManageBrowse({
  apiPath,
  defaultParams,
  fields,
  columns,
  details,
  rowKeyFields,
  caption,
  emptyTitle: pageEmptyTitle,
  emptyDescription: pageEmptyDescription,
  searchLabel,
  clientSearchFields,
  clientSearchLabel,
  clientFilter,
  detailLink,
}: ManageBrowseProps) {
  const [params, setParams] = useState<Record<string, string>>(defaultParams);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Row | null>(null);
  const [page, setPage] = useState(1);
  const [clientQuery, setClientQuery] = useState('');
  const [clientFilterValue, setClientFilterValue] = useState('');
  // (dot-1584) Chỉ kết luận rỗng cho đúng điều kiện đã tải thành công:
  // requested = lần yêu cầu gần nhất (thử lại đúng lần đó), loaded = điều
  // kiện của dữ liệu đang hiển thị. Sửa form sau khi tải không đổi kết luận.
  const [requestedParams, setRequestedParams] = useState<Record<string, string> | null>(null);
  const [loadedParams, setLoadedParams] = useState<Record<string, string> | null>(null);
  // (dot-1608) Phản hồi về muộn của lần tìm trước không ghi đè lần tìm mới.
  const seqRef = useRef(0);
  // MRQC r8 S3: id vùng chi tiết duy nhất theo khung (nhiều ManageBrowse
  // cùng trang) để nút Xem aria-controls trỏ đúng vùng của khung này.
  const detailId = useId();
  // MRQC r71 S3: id vùng lý do khóa duy nhất theo khung — nút
  // gửi/Thử lại bị khóa khi đang tải trỏ aria-describedby tới
  // dòng đếm status (đã có câu đang tải/thử lại), nút Trang
  // trước/sau bị khóa ở biên trỏ tới dòng số trang; trước đây
  // nút aria-disabled không describedby nên chỉ nghe "mờ"
  // không biết lý do khóa (mẫu vòng 70).
  const statusId = useId();
  const pageStatusId = useId();
  // MRQC r9 S3: nút Xem đã mở chi tiết, để Đóng trả focus về đó
  // thay vì rơi về body khi nút Đóng tháo khỏi DOM.
  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);
  // MRQC r33 S3: nút Thử lại + dòng đếm — thử lại thành công
  // chuyển focus tới dòng đếm thay vì rơi về body (mẫu vòng 26).
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r67 S3: vùng kết quả + chi tiết — tải lại thay bảng/
  // phân trang bằng LoadingState và đóng chi tiết, lọc
  // client-side thu hẹp bảng + đóng chi tiết; focus đang trong
  // vùng này (nút Xem/Trang trước/Trang sau/Đóng/link chi tiết,
  // kích hoạt Tìm/lọc bằng giọng nói hoặc chuột không đưa focus
  // vào nút gửi/ô lọc) phải được cứu sang dòng đếm status luôn
  // mounted trước khi tháo DOM, trừ nút Thử lại (vòng 33).
  const resultAreaRef = useRef<HTMLDivElement | null>(null);
  const rescueResultFocus = useCallback(() => {
    const active = document.activeElement;
    if (active && active !== loadRetryRef.current && resultAreaRef.current?.contains(active))
      resultCountRef.current?.focus();
  }, []);

  const fetchRows = useCallback(
    async (p: Record<string, string>) => {
      const seq = ++seqRef.current;
      const requested = { ...p };
      // MRQC r67 S3: cứu focus trong vùng kết quả/chi tiết
      // trước khi bật loading tháo bảng + chi tiết khỏi DOM.
      rescueResultFocus();
      setRequestedParams(requested);
      // MRQC r33 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
      // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
      // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
      setLoading(true);
      setSelected(null);
      setPage(1);
      try {
        const qs = new URLSearchParams(Object.fromEntries(Object.entries(requested).filter(([, v]) => v !== '')));
        const res = await fetch(`${apiPath}?${qs.toString()}`);
        // dot-1629: body rỗng/không phải JSON hoặc data không phải mảng
        // là lỗi tải (kèm HTTP), không nuốt thành danh sách trống.
        const json = (await res.json().catch(() => null)) as
          | { ok?: boolean; data?: Row[]; error?: string }
          | null;
        const dataRows = objectRows<Row>(json?.data); // dot-2145: mọi apiPath đều typedRows BFF
        if (!res.ok || json?.ok !== true || dataRows === null)
          // MRQC r75 S2: error gạch trần qua nameLabel như BllxTree vòng 74.
          throw new Error(nameLabel(json?.error, `Tải dữ liệu thất bại (HTTP ${res.status})`));
        if (seq !== seqRef.current) return;
        setRows(dataRows);
        setError(null);
        setLoadedParams(requested);
        // MRQC r33 S3: thử lại thành công thì nút Thử lại biến mất
        // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
        // đếm kết quả; tải bằng nút gửi không chuyển focus.
        if (document.activeElement === loadRetryRef.current)
          requestAnimationFrame(() => resultCountRef.current?.focus());
      } catch (e) {
        if (seq !== seqRef.current) return;
        setRows(null);
        setLoadedParams(null);
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    },
    [apiPath, rescueResultFocus],
  );

  useEffect(() => {
    void fetchRows(defaultParams);
    // Chỉ tải 1 lần lúc mở trang với param mặc định.
  }, []);

  // (dot-83) Lọc client-side trên dữ liệu đã tải — không gọi lại BFF.
  const hasClientFilter = Boolean(clientSearchFields?.length) || Boolean(clientFilter);
  const filterOptions = useMemo(
    () =>
      clientFilter && rows ? distinctFilterOptions(rows, clientFilter.field, clientFilter.labelField) : [],
    [clientFilter, rows],
  );
  const filteredRows = useMemo(
    () =>
      hasClientFilter
        ? filterRows(rows ?? [], {
            query: clientQuery,
            searchFields: clientSearchFields,
            filterField: clientFilter?.field,
            filterValue: clientFilterValue,
          })
        : (rows ?? []),
    [hasClientFilter, rows, clientQuery, clientSearchFields, clientFilter, clientFilterValue],
  );
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  // MRQC r29 S2: lọc thu hẹp danh sách trong khi đang ở trang cuối
  // thì trang hiện tại vượt tổng số trang — lát cắt rỗng bị hiện
  // như trạng thái trống thật dù vẫn còn dòng khớp (effect đặt lại
  // trang 1 chỉ chạy sau lượt vẽ đó). Kẹp trang hiệu lực khi vẽ.
  const effectivePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((effectivePage - 1) * PAGE_SIZE, effectivePage * PAGE_SIZE);
  // MRQC r29 S2: tải lại theo điều kiện mới mà giá trị lọc client-side
  // cũ không còn trong dữ liệu mới thì select hiện "Tất cả" nhưng
  // state vẫn lọc theo giá trị ẩn đó (danh sách rỗng khó hiểu) —
  // xóa giá trị lọc đã mất khỏi lựa chọn của dữ liệu đã tải.
  useEffect(() => {
    if (rows !== null && clientFilterValue !== '' && !filterOptions.some((o) => o.value === clientFilterValue)) {
      setClientFilterValue('');
    }
  }, [rows, filterOptions, clientFilterValue]);
  useEffect(() => {
    setPage(1);
    // (dot-1608) Chi tiết dòng đã chọn có thể không còn trong danh sách sau
    // khi lọc client-side — đóng lại thay vì trình bày như dòng đang xem.
    setSelected(null);
  }, [clientQuery, clientFilterValue]);

  // (dot-1584) Phân biệt 3 loại rỗng: lọc client-side hết dòng (danh sách đã
  // tải vẫn có dữ liệu), điều kiện form đã đổi nhưng chưa tìm lại, và rỗng
  // thật theo điều kiện đã tìm (mới dùng emptyTitle/emptyDescription của trang).
  const paramsChanged =
    loadedParams !== null &&
    [...new Set([...Object.keys(params), ...Object.keys(loadedParams)])].some(
      (k) => (params[k] ?? '') !== (loadedParams[k] ?? ''),
    );
  const clientFilterActive = clientQuery.trim() !== '' || clientFilterValue !== '';
  const clientFilteredEmpty =
    filteredRows.length === 0 && clientFilterActive && (rows?.length ?? 0) > 0;
  const emptyTitle = clientFilteredEmpty
    ? 'Không có dòng nào khớp bộ lọc trong danh sách đã tải'
    : paramsChanged
      ? 'Điều kiện tìm kiếm đã thay đổi'
      : pageEmptyTitle;
  const emptyDescription = clientFilteredEmpty
    ? 'Danh sách đã tải có dữ liệu nhưng không có dòng nào khớp từ khóa hoặc bộ lọc hiện tại. Xóa hoặc đổi bộ lọc để xem lại các dòng đã tải; trạng thái trống này không có nghĩa là hệ thống chưa có dữ liệu.'
    : paramsChanged
      ? 'Danh sách trống này là kết quả của điều kiện đã tìm trước đó, chưa áp dụng điều kiện hiện tại trên biểu mẫu. Bấm nút tìm kiếm hoặc tải lại phía trên để tìm theo điều kiện mới.'
      : pageEmptyDescription;
  const countText =
    filteredRows.length === 0
      ? clientFilteredEmpty
        ? 'Không có dòng nào khớp bộ lọc trong danh sách đã tải.'
        : paramsChanged
          ? 'Không tìm thấy dòng dữ liệu nào với điều kiện đã tìm trước đó; điều kiện hiện tại chưa được áp dụng.'
          : 'Không tìm thấy dòng dữ liệu nào với điều kiện đã tìm.'
      : clientFilterActive
        ? `Khớp bộ lọc trong danh sách đã tải: ${filteredRows.length}/${rows?.length ?? filteredRows.length} dòng dữ liệu thật.${paramsChanged ? ' Danh sách này theo điều kiện đã tìm trước đó; điều kiện hiện tại trên biểu mẫu chưa được áp dụng.' : ''}`
        : paramsChanged
          ? `Tìm thấy ${filteredRows.length} dòng dữ liệu thật. Danh sách này theo điều kiện đã tìm trước đó; điều kiện hiện tại chưa được áp dụng.`
          : `Tìm thấy ${filteredRows.length} dòng dữ liệu thật.`;
  const requestedChanged =
    requestedParams !== null &&
    [...new Set([...Object.keys(params), ...Object.keys(requestedParams)])].some(
      (k) => (params[k] ?? '') !== (requestedParams[k] ?? ''),
    );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // MRQC r14 S3: nút aria-disabled giữ focus khi đang tải —
    // chặn gửi trùng tại handler thay disabled tự khóa.
    if (loading) return;
    void fetchRows(params);
  }

  // MRQC r55 S3: cột đầu rỗng thì tên truy cập nút Xem/link chi
  // tiết chứa dấu gạch trần — fallback tiếng Việt như tiêu đề
  // chi tiết vòng 51 S2, dùng chung một nhãn dòng.
  // MRQC r62 S2: cellText đã tự fallback theo nhãn cột đầu, chỉ
  // còn thiếu cột mới dùng nhãn dòng chung.
  function rowLabel(row: Row): string {
    return columns[0] ? cellText(row, columns[0]) : '(không rõ thông tin dòng)';
  }

  function rowKey(row: Row, index: number): string {
    const parts = rowKeyFields.map((f) => rawFmt(row[f])).filter((p) => p !== '—');
    return parts.length > 0 ? `${parts.join('-')}-${index}` : String(index);
  }

  return (
    <div className="mt-4 min-w-0 max-w-full" data-testid="manage-browse">
      <form
        onSubmit={onSubmit}
        className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
        aria-label={`Biểu mẫu tìm kiếm: ${caption}`}
      >
        {/* MRQC r24 S2: điều khiển w-full + min-w-0 + max-w-full và
            nhãn bọc min-w-0 như ChamDiemClient vòng 9 — select lọc
            client-side lấy nhãn từ dữ liệu đã tải (tên loại bệnh án
            ở /mau-benh-an) dài nhất ép tràn ngang mobile. */}
        {fields.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map((f) => (
              <label key={f.name} className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
                {f.label}
                {f.options ? (
                  <select
                    name={f.name}
                    // MRQC r55 S3: aria-label rõ như select lọc
                    // client-side — tên suy từ label bọc có thể lẫn
                    // chữ các option ở một số trình đọc.
                    aria-label={f.label}
                    autoComplete="off"
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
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
                    autoCapitalize={f.code ? 'none' : undefined}
                    autoCorrect={f.code ? 'off' : undefined}
                    spellCheck={f.code ? false : undefined}
                    type={f.type === 'date' ? 'date' : 'text'}
                    // MRQC r51 S2: ô ngày không gắn gợi ý phím Tìm
                    // (không bàn phím chữ), như TinNhanClient r50.
                    enterKeyHint={f.type === 'date' ? undefined : 'search'}
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    placeholder={f.placeholder}
                    // MRQC r48 S3: placeholder là chữ đang hiện —
                    // đưa vào tên truy cập (Label in Name) để nói
                    // theo placeholder vẫn khớp ô, như vòng 45.
                    aria-label={f.placeholder ? `${f.label} (${f.placeholder})` : undefined}
                    className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                  />
                )}
              </label>
            ))}
          </div>
        ) : null}
        <div className="min-w-0 max-w-full">
          {/* MRQC r48 S3: đang tải hiện "Đang xử lý…" trơ — tên
              truy cập bắt đầu bằng đúng chữ đang hiện kèm
              searchLabel (Label in Name), như TinNhan vòng 45. */}
          <AppButton type="submit" aria-label={loading ? `Đang xử lý… ${searchLabel}` : undefined} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? statusId : undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''}>
            {loading ? 'Đang xử lý…' : searchLabel}
          </AppButton>
        </div>
      </form>

      {hasClientFilter ? (
        <div
          className="mt-4 flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
          data-testid="manage-client-filter"
        >
          {clientSearchFields && clientSearchFields.length > 0 ? (
            <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
              {clientSearchLabel ?? 'Tìm kiếm trong danh sách đã tải'}
              <input
                type="search"
                name="manage-client-query"
                enterKeyHint="search"
                autoComplete="off"
                value={clientQuery}
                onChange={(e) => {
                  // MRQC r67 S3: lọc đóng chi tiết/thu hẹp bảng —
                  // cứu focus trong vùng kết quả trước khi áp lọc.
                  rescueResultFocus();
                  setClientQuery(e.target.value);
                }}
                placeholder="Nhập tên hoặc mã để lọc…"
                // MRQC r48 S3: placeholder nằm trong tên truy cập
                // (Label in Name) — nói theo placeholder vẫn khớp.
                aria-label={`${clientSearchLabel ?? 'Tìm kiếm trong danh sách đã tải'} (Nhập tên hoặc mã để lọc…)`}
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              />
            </label>
          ) : null}
          {clientFilter ? (
            <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
              {clientFilter.label}
              <select
                name="manage-client-filter"
                autoComplete="off"
                value={clientFilterValue}
                onChange={(e) => {
                  // MRQC r67 S3: như ô tìm client-side ở trên.
                  rescueResultFocus();
                  setClientFilterValue(e.target.value);
                }}
                aria-label={clientFilter.label}
                className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              >
                <option value="">{clientFilter.allLabel ?? 'Tất cả'}</option>
                {filterOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                    {o.label !== o.value ? ` (${o.value})` : ''}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      ) : null}

      {/* MRQC r67 S3: div bọc không lớp gom vùng kết quả + chi
          tiết cho cứu focus ở rescueResultFocus — thẻ/thứ tự cũ
          giữ nguyên, không đổi bố cục. */}
      <div ref={resultAreaRef}>
      <div className="mt-4 min-w-0 max-w-full" data-testid="manage-browse-result">
        {/* MRQC r33 S3: dòng đếm luôn mounted (sr-only khi chưa có
            kết quả hiện được) — chữ đổi trong vùng sống đã hiện
            diện mới được thông báo; trước đây vùng chỉ mount ở
            nhánh thành công kèm nội dung sẵn. */}
        <p
          ref={resultCountRef}
          tabIndex={-1}
          className={
            error || (loading && rows === null)
              ? 'sr-only'
              : 'mb-2 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'
          }
          role="status"
          aria-busy={loading || undefined}
          data-testid="manage-browse-count"
          id={statusId}
        >
          {error
            ? loading
              ? `Đang thử lại tải ${caption}…`
              : ''
            : loading && rows === null
              ? `Đang tải ${caption}…`
              : `${countText}${loading ? ' — đang tải lại…' : ''}`}
        </p>
        {/* MRQC r33 S3: khối lỗi tự vẽ (mẫu PatientSearch vòng 26)
            thay ErrorState dùng chung — nút Thử lại của ErrorState
            chỉ tên trơ, không ref/aria-disabled nên focus rơi về
            body khi thử lại và bấm đúp gửi trùng.
            MRQC r39 S3: khối luôn mounted, trống sr-only — vùng
            role="alert" chèn kèm nội dung không được thông báo
            tin cậy; nút Thử lại ngoài vùng sống, chỉ hiện khi có
            lỗi và còn mounted suốt lúc thử lại (lỗi không xóa
            lúc bắt đầu tải). */}
        <div className={error ? 'flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
          <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">
            {error ? (
              <>
                Không tải được dữ liệu:{' '}
                {requestedChanged
                  ? `${error} Thử lại sẽ tải lại đúng điều kiện của lần yêu cầu trước, chưa áp dụng điều kiện hiện tại trên biểu mẫu.`
                  : error}
              </>
            ) : (
              ''
            )}
          </span>
          {error ? (
            <button
              type="button"
              ref={loadRetryRef}
              // MRQC r55 S3: khi bận đổi chữ hiện + tên truy cập
              // sang "Đang xử lý…" như StaffByDuty/SysConfig vòng
              // 53 (Label-in-Name), nút vẫn mounted/focus được.
              aria-label={loading ? `Đang xử lý… thử lại tải ${caption}` : `Thử lại tải ${caption}`}
              aria-disabled={loading || undefined}
              aria-busy={loading || undefined}
              aria-describedby={loading ? statusId : undefined}
              className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
              onClick={() => { if (!loading) void fetchRows(requestedParams ?? params); }}
            >
              {loading ? 'Đang xử lý…' : 'Thử lại'}
            </button>
          ) : null}
        </div>
        {error ? null : loading ? (
          <LoadingState label="Đang tải dữ liệu thật từ hệ thống gốc…" />
        ) : (
          <>
            <AppTable
              caption={caption}
              columns={[
                ...columns.map((c) => ({
                  key: c.key,
                  header: c.label,
                  render: (row: Row) => cellNode(row, c),
                })),
                {
                  key: '__detail',
                  header: 'Chi tiết',
                  render: (row: Row) => (
                    <AppButton
                      variant="secondary"
                      aria-pressed={selected === row}
                      aria-controls={selected === row ? detailId : undefined}
                      aria-label={`Xem chi tiết ${rowLabel(row)} trong ${caption}`}
                      onClick={(e: ReactMouseEvent<HTMLButtonElement>) => {
                        detailTriggerRef.current = e.currentTarget;
                        // MRQC r9 S3: bấm lại dòng đang chọn thì đóng,
                        // aria-pressed mới nói đúng trạng thái.
                        setSelected(selected === row ? null : row);
                      }}
                    >
                      Xem
                    </AppButton>
                  ),
                },
              ]}
              rows={pageRows}
              getRowKey={(row, i) => rowKey(row, (effectivePage - 1) * PAGE_SIZE + i)}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
            />
            {filteredRows.length > PAGE_SIZE ? (
              <nav
                aria-label={`Phân trang ${caption}`}
                className="mt-3 flex min-w-0 max-w-full flex-wrap items-center gap-2"
                data-testid="manage-pagination"
              >
                {/* MRQC r21 S3: đổi trang đóng chi tiết dòng cũ —
                    dòng rời trang đang hiện thì nút Xem đã mở bị
                    tháo, Đóng trả focus về nút đã tháo sẽ rơi về
                    body (cùng lý do lọc client-side dot-1608).
                    MRQC r10 S3: aria-disabled thay disabled — nút đang
                    focus tới trang đầu/cuối không bị disabled làm
                    focus rơi về body; onClick chặn khi đã khóa. */}
                <AppButton
                  variant="secondary"
                  aria-disabled={effectivePage <= 1 || undefined}
                  aria-describedby={effectivePage <= 1 ? pageStatusId : undefined}
                  className={effectivePage <= 1 ? 'cursor-not-allowed opacity-50' : undefined}
                  aria-label={effectivePage > 1 ? `Trang trước ${caption}, tới trang ${effectivePage - 1}` : `Trang trước ${caption}`}
                  onClick={() => { if (effectivePage > 1) { setPage(effectivePage - 1); setSelected(null); } }}
                >
                  Trang trước
                </AppButton>
                {/* MRQC r48 S3: số trang là vùng status luôn
                    mounted cùng nav — đổi trang focus vẫn ở nút
                    Trang trước/sau, số trang mới được thông báo
                    thay vì chỉ hiện bằng mắt. */}
                {/* MRQC r71 S3: span bọc mang id lý do khóa biên
                    trang cho nút Trang trước/sau aria-describedby
                    — span status cũ giữ nguyên văn. */}
                <span id={pageStatusId}><span role="status" className="text-sm text-slate-700">
                  Trang {effectivePage} / {totalPages}
                </span></span>
                <AppButton
                  variant="secondary"
                  aria-disabled={effectivePage >= totalPages || undefined}
                  aria-describedby={effectivePage >= totalPages ? pageStatusId : undefined}
                  className={effectivePage >= totalPages ? 'cursor-not-allowed opacity-50' : undefined}
                  aria-label={effectivePage < totalPages ? `Trang sau ${caption}, tới trang ${effectivePage + 1}` : `Trang sau ${caption}`}
                  onClick={() => { if (effectivePage < totalPages) { setPage(effectivePage + 1); setSelected(null); } }}
                >
                  Trang sau
                </AppButton>
              </nav>
            ) : null}
          </>
        )}
      </div>

      {selected ? (
        <section
          id={detailId}
          aria-label={`Chi tiết dòng đã chọn trong ${caption}`}
          data-testid="manage-detail"
          className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-4"
        >
          <div className="flex min-w-0 max-w-full items-center justify-between gap-2">
            {/* MRQC r51 S2: cột đầu rỗng thì dấu gạch kèm fallback
                tiếng Việt, không "Chi tiết: —" trơ. MRQC r62 S2:
                cellText tự fallback theo nhãn cột, bỏ hậu tố gạch. */}
            <h2 className="min-w-0 break-words [overflow-wrap:anywhere] text-lg font-semibold text-slate-900">Chi tiết{columns[0] ? `: ${cellText(selected, columns[0])}` : ''}</h2>
            <AppButton variant="secondary" className="shrink-0" aria-label={`Đóng chi tiết dòng đã chọn trong ${caption}`} onClick={() => { setSelected(null); detailTriggerRef.current?.focus(); }}>              Đóng
            </AppButton>
          </div>
          <dl className="mt-3 grid gap-2 md:grid-cols-2">
            {details.map((d) => (
              <div key={d.key} className="flex min-w-0 flex-col gap-0.5 border-b border-slate-100 pb-2">
                <dt className="text-sm font-semibold uppercase tracking-wide text-slate-500">{d.label}</dt>
                <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-800">{cellValueNode(cellText(selected, d))}</dd>
              </div>
            ))}
          </dl>
          {detailLink ? (
            (() => {
              // MRQC r80 S2: trường liên kết gạch trần "-"/" — "
              // (cột char đệm) như vắng mặt qua nameLabel như ô
              // bảng/chi tiết — trim() cũ cho qua nên requireFields
              // gạch trần vẫn dựng liên kết tham số "-", tham số
              // tùy chọn gạch trần cũng đi nguyên văn (họ vòng 77);
              // mã thật (chuỗi/số hữu hạn) giữ nguyên đã trim, sai
              // kiểu thành rỗng như cũ.
              const str = (v: unknown) => (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) ? nameLabel(v, '') : '');
              if (detailLink.requireFields.some((f) => str(selected[f]) === '')) return null;
              const sp = new URLSearchParams(
                Object.fromEntries(
                  Object.entries(detailLink.params).map(([param, field]) => [param, str(selected[field])]),
                ),
              );
              const href = `${detailLink.basePath}?${sp.toString()}${detailLink.hash ? `#${detailLink.hash}` : ''}`;
              return (
                <p className="mt-3">
                  <a
                    href={href}
                    aria-label={`${detailLink.label}: ${rowLabel(selected)}`}
                    className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full break-words [overflow-wrap:anywhere] min-w-[44px]"
                  >
                    {detailLink.label}
                  </a>
                </p>
              );
            })()
          ) : null}
        </section>
      ) : null}
      </div>
    </div>
  );
}
