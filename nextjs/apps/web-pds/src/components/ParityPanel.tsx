'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { pdsNumberFieldErrorKind } from '@/lib/form-number';
import { AppButton, AppTable } from '@his-next/ui-web';
import { foldSearchText, formatCellValue, formatNumber2, friendlyErrorMessage } from '@his-next/i18n';
import { fetchParityOptions } from '@/lib/yfbm-options';
import { identityText, scalarFormText } from '@/lib/identity-text';

/**
 * dot-150 — bảng + form dùng chung cho các trang parity PDS.
 * Dữ liệu thật qua BFF /api/pds/parity (allowlist endpoint bọc controller gốc).
 * Hỗ trợ: lọc từ khóa, phân trang grid backend, tạo/sửa/xóa (xác nhận),
 * select nạp từ endpoint lookup, bộ lọc phụ (kho/trạng thái...).
 * Không hiện dữ liệu giả: lỗi backend hiện nguyên thông điệp tiếng Việt.
 */
export interface ParityColumn {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  /** Map giá trị thô -> nhãn hiển thị (vd zt 1 -> Đang dùng). */
  labels?: Record<string, string>;
  /**
   * dot-1665: nhãn khi giá trị rỗng/không khớp labels (formatter gốc
   * mzzybz SysMedicine: else 'Khác' kể cả null). Chỉ áp khi có labels;
   * không khai giữ nguyên '—'/giá trị thô như cũ.
   */
  defaultLabel?: string;
  /**
   * dot-1787: cột tiền gốc có formatter cố định 2 số thập phân (ReceiptQueryV2/
   * Approval pjze/ljze/zje/jxcj + chi tiết jj) — hiện đúng 2 số thập
   * phân qua formatNumber2 vi-VN (123,40; 1.234,50) thay formatCellValue
   * chung (123,4). Opt-in từng cột; không khai giữ nguyên. Null/rỗng
   * vẫn '—' như cũ, không bịa 0,00 cho dữ liệu thiếu.
   */
  format?: 'money2';
}

export interface ParityField {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'date';
  required?: boolean;
  /** Giá trị khởi tạo khi tạo mới; sửa bản ghi vẫn lấy giá trị thật của bản ghi. */
  defaultValue?: string;
  /** Bước nhập số (vd '1' cho số nguyên); mặc định 'any' để nhập thập phân giá. */
  step?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  /** Endpoint lookup trả [{id,text}] hoặc rows có idField/textField. */
  optionsEndpoint?: string;
  optionsParams?: Record<string, unknown>;
  idField?: string;
  textField?: string;
  /**
   * dot-1487: mặc định = phần tử đầu options động (gốc: CurrentYfbm =
   * FirstOrDefault danh sách kho của user). Chỉ khai cho "kho hiện tại";
   * kho đích/nhận không khai — người dùng phải chọn.
   */
  defaultFirstOption?: boolean;
}

export interface ParityFilter {
  name: string;
  label: string;
  /**
   * dot-1622: filter nhập tay như gốc ApplyDelivery (slbm text,
   * txtStartDate/txtEndDate date) / Purchase kssj/jssj — trước đây
   * ParityFilter chỉ select nên các trang phải hardcode listParams,
   * người dùng không đổi được điều kiện lọc gốc. Không khai = select.
   */
  type?: 'select' | 'text' | 'date';
  placeholder?: string;
  /** dot-1622: filter date gửi cuối ngày (SQL <= @endTime, gốc chọn cả giờ). */
  endOfDay?: boolean;
  /**
   * dot-1622: options phụ thuộc giá trị filter khác (rkbm đích =
   * GetTheLowerYfbmCodeList theo yfbmCode kho hiện tại, gốc
   * DirectDeliveryBatch GetTargetDept). Map param -> tên filter nguồn;
   * đổi nguồn thì xóa giá trị phụ thuộc và nạp lại options.
   */
  optionsParamsFromFilter?: Record<string, string>;
  /** Options tĩnh; bỏ trống khi dùng optionsEndpoint (dot-1487 kho động). */
  options?: { value: string; label: string }[];
  optionsEndpoint?: string;
  optionsParams?: Record<string, unknown>;
  idField?: string;
  textField?: string;
  /** Mặc định phần tử đầu options động — xem ParityField.defaultFirstOption. */
  defaultFirstOption?: boolean;
  /**
   * dot-1588: nhãn khi options động rỗng. Mặc định giữ nguyên
   * 'Chưa có kho được gán' cho filter kho (dot-1487); filter động khác
   * (đợt kiểm kê pdId) khai nhãn riêng, không báo sai là kho.
   */
  emptyOptionsLabel?: string;
  /**
   * dot-1630: nhãn option rỗng của filter select không bắt buộc (vd
   * fybm chuyen-kho: rỗng = không lọc kho phát như gốc Warehousing
   * gửi fybm=''). Không khai giữ 'Vui lòng chọn' (filter bắt buộc
   * chọn như rkbm xuat-kho dot-1603).
   * dot-1670 (fix-forward verify dot-1661): có khai thì option rỗng
   * luôn hiện bất kể giá trị hiện tại, để chọn lại bỏ lọc được (vd
   * 'Tất cả phân loại' ypflCode, 'Tất cả nhà thuốc phát' fybm) như
   * gốc xóa trắng ô lọc; không khai chỉ hiện khi đang rỗng.
   */
  emptyOptionLabel?: string;
  /**
   * dot-1630: filter date có defaultValue tương đối (gốc ApplyDelivery/
   * Warehousing mặc định -31 ngày..hôm nay) nhưng xóa trắng được để bỏ
   * lọc ngày như gốc (WdatePicker xóa được). Không khai thì xóa trắng
   * giữ defaultValue (kssj/jssj mua-thuoc, backend DateTime không
   * nullable và không có sentinel bỏ lọc). emptyValue là giá trị gửi
   * khi rỗng: mặc định '' (backend string bỏ lọc); backend DateTime
   * có sentinel <= MinDateTime thì khai '0001-01-01'; backend
   * DateTime? bỏ lọc khi null (dot-1687 linh-thuoc) thì khai null —
   * '' vỡ bind JSON DateTime?.
   */
  clearable?: boolean;
  emptyValue?: string | null;
  defaultValue?: string;
  /** Bước nhập số (vd '1' cho số nguyên); mặc định 'any' để nhập thập phân giá. */
  step?: string;
  /**
   * dot-1495: gửi giá trị filter dạng số thay chuỗi — API gốc khai int
   * (vd GridRequest.ddzt trạng thái duyệt mua hàng), chuỗi "1" không
   * bind được int. Chỉ khai cho filter số; filter cũ giữ chuỗi.
   */
  numeric?: boolean;
}

export interface ParityConfig {
  /** Endpoint danh sách (grid {rows,total,page,records} hoặc mảng). */
  listEndpoint: string;
  listParams?: Record<string, unknown>;
  /** true nếu listEndpoint nhận page/rows/keyword phân trang backend. */
  paged?: boolean;
  columns: ParityColumn[];
  rowKey: string;
  /** Form tạo/sửa; bỏ trống = chỉ đọc. */
  formFields?: ParityField[];
  submitEndpoint?: string;
  /** Endpoint nạp bản ghi đầy đủ trước khi sửa (tránh ghi đè mất field không có trên form). */
  formEndpoint?: string;
  formKeyParam?: string;
  /** Tên param chứa entity khi submit (mặc định 'entity'). */
  entityParam?: string;
  /** Param khóa khi sửa/xóa: tên param + field khóa trong row. */
  keyParam?: string;
  keyField?: string;
  deleteEndpoint?: string;
  deleteLabel?: string;
  /** dot-1443: nhãn nút row action khi không phải xóa (vd Hủy bỏ/Kết thúc). */
  deleteButtonLabel?: string;
  /** dot-1443: thông điệp thành công tương ứng nhãn nút (mặc định Đã xóa.). */
  deleteNotice?: string;
  /**
   * dot-1443: chỉ hiện nút khi row[field] thuộc values — guard trạng thái
   * gốc (vd PurchaseDelete chỉ ddzt=1 Đã lưu, Abandonzt chỉ ffzt 0/1).
   * Backend vẫn validate; guard này khớp ẩn/hiện nút của trang gốc.
   */
  deleteWhen?: { field: string; values: string[] };
  /**
   * dot-1472: thao tác ghi theo dòng ngoài xóa (vd Nghiệm thu, bổ sung số
   * hóa đơn khi đang trống, sửa hạn dùng) — khóa lấy từ dòng chọn như trang
   * gốc, không nhập tay mã ẩn. `when`/`whenEmpty` khớp guard ẩn/hiện của
   * gốc; `prompt` nhập một giá trị trước khi xác nhận ({value} trong
   * confirmLabel được thay bằng giá trị đã nhập). Backend vẫn validate.
   */
  rowActions?: ParityRowAction[];
  /**
   * dot-1518: danh sách chi tiết theo dòng chính (master-detail như gốc
   * ReceiptApproval: chọn chứng từ -> SelectReceipDetailInfo(crkId,djlx)
   * -> grid chi tiết). Nút "Chi tiết" lấy param từ dòng chính, không nhập
   * tay mã ẩn; rowActions của chi tiết giữ guard when/whenEmpty của gốc
   * (vd bổ sung số hóa đơn chỉ khi fph dòng chi tiết trống). Trang không
   * khai detail giữ hành vi cũ.
   */
  detail?: ParityDetailConfig;
  filters?: ParityFilter[];
  searchPlaceholder?: string;
  /**
   * dot-1564: tên param backend thật cho ô tìm kiếm (mặc định
   * 'keyword' khi paged). Endpoint chứng từ SelectReceiptMainInfo(V2)
   * không đọc keyword — gốc ReceiptApproval/ReceiptQuery gửi pdh
   * (txtPDH) — nên trang chứng từ khai searchParam: 'pdh', không khai
   * giữ 'keyword' cũ. dot-1653: khai tường minh thì gửi cả khi
   * non-paged (bao-cao GetDrugDeliveryList trả List, không phân
   * trang, param gốc keyWork) và không lọc client lại trên cột hiển
   * thị — server đã LIKE cả cột không hiển thị (CardNo/Fph) nên lọc
   * lại sẽ loại đúng dòng khớp Số thẻ/Số hóa đơn. Panel non-paged
   * không khai searchParam giữ nguyên lọc client, không gửi keyword.
   */
  searchParam?: string;
  /**
   * dot-1612: ẩn ô tìm khi gốc không có ô tìm text và API không đọc
   * keyword (mua-thuoc Purchase/Index chỉ kssj/jssj; xuat-kho
   * DirectDeliveryBatch chỉ kho hiện tại + đích rkbm). Trước đây ô tìm
   * hiện nhưng gõ gì cũng không lọc (keyword gửi đi bị API bỏ qua).
   * Panel không khai giữ ô tìm cũ; nút Tìm vẫn tải lại theo filter.
   */
  hideSearch?: boolean;
  emptyTitle?: string;
  note?: string;
  pageSize?: number;
  /**
   * dot-1807: footer tổng như jqGrid gốc InventoryQueryV2
   * (footerrow + completeMethod: getCol 'sum' pdscy/spje/pqje/ykje,
   * nhãn 'Tổng cộng' ở cột sjslstr). getCol chỉ cộng dòng đang nạp
   * (trang hiện tại) nên FE cộng đúng rows trang hiện tại, ghi rõ
   * '(trang hiện tại)', không trình bày như tổng toàn bộ đợt.
   * AppTable (package dùng chung) chưa có tfoot nên hiện dòng tổng
   * ngay dưới bảng. Không khai = không hiện, trang cũ giữ nguyên.
   * Giá trị null/không phải số bị bỏ qua như getCol; định dạng qua
   * formatCellValue như ô thường (gốc không formatter toFixed nên
   * không money2).
   */
  footerSums?: { label: string; keys: string[] };
}

export interface ParityRowAction {
  endpoint: string;
  label: string;
  confirmLabel: string;
  notice: string;
  keyParam: string;
  keyField: string;
  fixedParams?: Record<string, unknown>;
  when?: { field: string; values: string[] };
  /** Chỉ hiện nút khi row[field] trống/null (gốc: ô nhập hóa đơn khi chưa có số). */
  whenEmpty?: string;
  prompt?: { param: string; label: string; type?: 'text' | 'date'; maxLength?: number };
}

export interface ParityDetailConfig {
  title: string;
  endpoint: string;
  /** Param gửi backend -> field lấy từ dòng chính (vd { crkId: 'crkId', djlx: 'djlx' }). */
  params: Record<string, string>;
  columns: ParityColumn[];
  rowKey: string;
  /** Field dòng chính hiện cạnh tiêu đề chi tiết (vd pdh số chứng từ). */
  labelField?: string;
  emptyTitle?: string;
  rowActions?: ParityRowAction[];
}

type Row = Record<string, unknown>;

async function callParity<T>(endpoint: string, params: Record<string, unknown>): Promise<T> {
  const res = await fetch('/api/pds/parity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint, params }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: T; error?: string } | null;
  // dot-2107: error toàn khoảng trắng truthy qua || chặn fallback,
  // error object thành '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data as T;
}

function displayValue(row: Row, col: ParityColumn): string {
  const v = row[col.key];
  // dot-2056: nhãn chỉ khớp mã scalar trim (mảng ['1'] trước đây khớp
  // giả, mã đệm trượt); trắng/Infinity coi như thiếu. Bool/object
  // không nhãn giữ formatCellValue như cũ.
  const s =
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null;
  if (s === '' || (typeof v === 'number' && !Number.isFinite(v))) {
    return col.labels && col.defaultLabel !== undefined ? col.defaultLabel : '—';
  }
  if (s !== null && col.labels && col.labels[s] !== undefined) return col.labels[s];
  if (col.labels && col.defaultLabel !== undefined) return col.defaultLabel;
  if (col.format === 'money2') {
    const n = typeof v === 'number' ? v : s !== null && /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : Number.NaN;
    if (Number.isFinite(n)) return formatNumber2(n);
  }
  return formatCellValue(v, col.key);
}

// dot-1812 fix-forward verify-1807: pdscy SQL là chuỗi số lượng
// kèm đơn vị (f_getYfbmYpComplexYpSlandDw) nên cộng số dẫn đầu
// như getCol 'sum' gốc (parseFloat trên nội dung ô), thay regex
// số thuần bỏ qua hết -> tổng hiện 0 sai lệch. Null/rỗng/không
// có số dẫn đầu vẫn bỏ qua; cột tiền số thuần không đổi.
function footerSum(rows: Row[], key: string): number {
  let sum = 0;
  for (const row of rows) {
    const v = row[key];
    const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : Number.NaN;
    if (Number.isFinite(n)) sum += n;
  }
  return sum;
}

/**
 * dot-2180 (partial-fix133, verify173): bỏ lọc lặng/fallback/Math.max
 * của dot-2107, fail-closed theo spec trực tiếp PDS.API (BFF
 * /api/pds/parity trả {ok:true,data} nguyên văn; mọi listEndpoint/
 * detail của panel hoặc trả mảng trần IList<VO> object — vd
 * AntibioticType/SelectGridList, DispensePatientInfoQuery,
 * SelectReceipDetailInfo — hoặc ParityPaging.PageResult
 * {rows,total:p.total,page,records:p.records} với Pagination.cs int:
 * records >= rows.length, records = 0 <=> total = 0). Trước đây data
 * null/chuỗi/thiếu rows, dòng rác bị lọc, records chuỗi/hỏng lùi
 * total/số dòng, records < rows.length nâng bằng Math.max đều thành
 * danh sách rỗng/thiếu/tổng giả. Lệch spec -> ném lỗi để load/
 * loadDetail hiện error/detailError sẵn có; [] thật, rỗng 0/0 và
 * trang vượt cuối (rows rỗng, records > 0) giữ nguyên. Không xét
 * page: panel không dùng và shape thống kê cùng họ không có page.
 */
export function parityListState(data: unknown): { rows: Row[]; total: number } {
  const bad = () => new Error('Dữ liệu lưới trả về không đúng định dạng');
  const onlyRows = (arr: unknown): Row[] => {
    if (!Array.isArray(arr)) throw bad();
    for (const row of arr) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad();
    }
    return arr as Row[];
  };
  if (Array.isArray(data)) {
    const rows = onlyRows(data);
    return { rows, total: rows.length };
  }
  if (!data || typeof data !== 'object') throw bad();
  const d = data as { rows?: unknown; records?: unknown; total?: unknown };
  const rows = onlyRows(d.rows);
  const count = (v: unknown): number => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) throw bad();
    return v;
  };
  const records = count(d.records);
  const totalPages = count(d.total);
  if (records < rows.length) throw bad();
  if ((records === 0) !== (totalPages === 0)) throw bad();
  return { rows, total: records };
}

export function ParityPanel({ config }: { config: ParityConfig }) {
  const pageSize = config.pageSize ?? 15;
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>(() =>
    Object.fromEntries((config.filters ?? []).map((f) => [f.name, f.defaultValue ?? f.options?.[0]?.value ?? ''])),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [editingBase, setEditingBase] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState<Record<string, { value: string; label: string }[]>>({});
  const [detailRow, setDetailRow] = useState<Row | null>(null);
  const [detailRows, setDetailRows] = useState<Row[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const seq = useRef(0);
  const detailSeq = useRef(0);
  // dot-1967: seq theo filter cho options phụ thuộc (như StockActionPanel).
  const optionsSeqRef = useRef<Record<string, number>>({});

  const load = useCallback(
    async (p: number, kw: string, flt: Record<string, string>) => {
      const my = ++seq.current;
      // dot-1518: tải lại danh sách chính thì xóa chi tiết cũ như gốc
      // (btn_search clearGridData grid chi tiết) — tránh guard fph của
      // chứng từ cũ áp lên danh sách mới.
      detailSeq.current += 1;
      setDetailRow(null);
      setDetailRows([]);
      setDetailError('');
      setDetailLoading(false);
      setLoading(true);
      setError('');
      try {
        // dot-1495: filter numeric gửi số (API int); còn lại giữ chuỗi như cũ.
        const fltParams = Object.fromEntries(
          Object.entries(flt).map(([k, v]) => {
            const f = config.filters?.find((x) => x.name === k);
            // dot-1622: date có defaultValue (kssj/jssj DateTime backend
            // không nullable) bị xóa trắng thì giữ mặc định, không gửi ''
            // làm bind lỗi. dot-1630: date clearable (mặc định tương đối
            // -31..hôm nay như gốc) xóa trắng thì gửi emptyValue để bỏ
            // lọc ngày như gốc, không kẹt ở mặc định.
            const value =
              f?.type === 'date' && v === ''
                ? f.clearable
                  ? f.emptyValue !== undefined
                    ? f.emptyValue
                    : ''
                  : f.defaultValue
                    ? f.defaultValue
                    : v
                : v;
            return [
              k,
              // dot-1648: filter numeric rỗng (Tất cả, vd djlx int?) gửi
              // null để bỏ lọc — '' vỡ bind int?/int, 0 lại lọc rỗng.
              f?.numeric
                ? value === ''
                  ? null
                  : Number(value)
                : f?.endOfDay && value
                  ? `${value} 23:59:59`
                  : value,
            ];
          }),
        );
        const params: Record<string, unknown> = { ...(config.listParams ?? {}), ...fltParams };
        if (config.paged) {
          params.page = p;
          params.rows = pageSize;
        }
        // dot-1612: hideSearch thì không gửi param tìm chết nữa.
        // dot-1653: searchParam khai tường minh (keyWork bao-cao) gửi
        // cả khi non-paged — trước đây chỉ gửi trong nhánh paged nên
        // keyWork là param chết, ô tìm chỉ lọc client cột hiển thị.
        // Panel non-paged không khai searchParam vẫn không gửi
        // keyword (giữ lọc client như cũ, không hồi quy).
        if (!config.hideSearch && (config.paged || config.searchParam)) params[config.searchParam ?? 'keyword'] = kw;
        const data = await callParity<unknown>(config.listEndpoint, params);
        if (my !== seq.current) return;
        if (Array.isArray(data)) {
          // dot-1653: đã gửi searchParam cho server lọc (LIKE cả cột
          // không hiển thị CardNo/Fph) thì không lọc client lại.
          // dot-2180: parityListState fail-closed dòng rác trước lọc client.
          const q = config.searchParam ? '' : foldSearchText(kw.trim());
          const clean = parityListState(data).rows;
          const filtered = q
            ? clean.filter((r) =>
                config.columns.some((c) => foldSearchText(identityText(r[c.key])).includes(q)), // dot-2069: mảng/bool/Infinity không khớp giả
              )
            : clean;
          setRows(filtered);
          setTotal(filtered.length);
        } else {
          const listState = parityListState(data);
          setRows(listState.rows);
          setTotal(listState.total);
        }
        setPage(p);
      } catch (e) {
        if (my === seq.current) setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      } finally {
        if (my === seq.current) setLoading(false);
      }
    },
    [config, pageSize],
  );

  useEffect(() => {
    // dot-1487: filter động (kho theo phiên) phải nạp options trước lần tải
    // đầu để mặc định phần tử đầu áp dụng ngay — không tải với kho rỗng rồi
    // tải lại. Options lỗi/rỗng vẫn tải một lần với giá trị hiện có (trung
    // thực: backend trả lỗi/rỗng nguyên văn, không bịa kho demo).
    const dynamicFilters = (config.filters ?? []).filter((f) => f.optionsEndpoint);
    if (dynamicFilters.length === 0) {
      void load(1, '', filters);
      return;
    }
    void (async () => {
      const next = { ...filters };
      const loadOptions = async (f: ParityFilter) => {
        try {
          const fromFilter = Object.fromEntries(
            Object.entries(f.optionsParamsFromFilter ?? {}).map(([param, source]) => [
              param,
              next[source] ?? '',
            ]),
          );
          const opts = await fetchParityOptions(
            f.optionsEndpoint!,
            { ...(f.optionsParams ?? {}), ...fromFilter },
            f.idField ?? 'id',
            f.textField ?? 'text',
          );
          setOptions((prev) => ({ ...prev, [f.name]: opts }));
          if (f.defaultFirstOption && !next[f.name] && opts[0]) next[f.name] = opts[0].value;
        } catch {
          setOptions((prev) => ({ ...prev, [f.name]: [] }));
        }
      };
      // dot-1622: filter phụ thuộc (rkbm theo yfbmCode) nạp SAU filter
      // nguồn đã có mặc định phần tử đầu, không nạp với kho rỗng.
      await Promise.all(dynamicFilters.filter((f) => !f.optionsParamsFromFilter).map(loadOptions));
      await Promise.all(dynamicFilters.filter((f) => f.optionsParamsFromFilter).map(loadOptions));
      setFilters(next);
      void load(1, '', next);
    })();
    // Chỉ chạy một lần khi mount (filters khởi tạo từ config tĩnh).
  }, []);

  useEffect(() => {
    for (const f of config.formFields ?? []) {
      if (!f.optionsEndpoint) continue;
      void (async () => {
        try {
          const opts = await fetchParityOptions(
            f.optionsEndpoint!,
            f.optionsParams ?? {},
            f.idField ?? 'id',
            f.textField ?? 'text',
          );
          setOptions((prev) => ({ ...prev, [f.name]: opts }));
          if (f.defaultFirstOption && opts[0]) {
            setForm((prev) => (prev[f.name] ? prev : { ...prev, [f.name]: opts[0].value }));
          }
        } catch {
          /* lookup lỗi: select trống, form vẫn gửi được giá trị nhập tay nếu text */
          setOptions((prev) => ({ ...prev, [f.name]: [] }));
        }
      })();
    }
    // Chỉ nạp options form một lần khi mount.
  }, []);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function openCreate() {
    setEditing(null);
    setEditingBase(null);
    setForm(Object.fromEntries((config.formFields ?? []).map((f) => [f.name, f.defaultValue ?? (f.defaultFirstOption ? (options[f.name]?.[0]?.value ?? '') : '')])));
    setFormOpen(true);
    setNotice('');
  }

  async function openEdit(row: Row) {
    setEditing(row);
    setEditingBase(row);
    let source = row;
    if (config.formEndpoint && config.keyField) {
      try {
        const full = await callParity<Row>(config.formEndpoint, {
          [config.formKeyParam ?? 'keyValue']: row[config.keyField],
        });
        if (full && typeof full === 'object') {
          source = full;
          setEditingBase(full);
        }
      } catch (e) {
        setError(friendlyErrorMessage(e, 'Không nạp được bản ghi'));
        return;
      }
    }
    setForm(
      Object.fromEntries(
        // dot-2063: ô sửa từ bản ghi thật — object/mảng/Infinity
        // thành '' thay '[object Object]' rồi Lưu ghi đè.
        (config.formFields ?? []).map((f) => [f.name, scalarFormText(source[f.name])]),
      ),
    );
    setFormOpen(true);
    setNotice('');
  }

  async function submit() {
    if (!config.submitEndpoint) return;
    for (const f of config.formFields ?? []) {
      const v = (form[f.name] ?? '').trim();
      if (f.required && !v) {
        setError(`Vui lòng nhập ${f.label}`);
        return;
      }
      // dot-2095: guard int32/decimal/precision theo spec backend
      // (xem pdsNumberFieldErrorKind) thay finite>=0 trần.
      if (f.type === 'number' && v !== '') {
        const kind = pdsNumberFieldErrorKind(f.step, v);
        if (kind) {
          setError(
            kind === 'integer' ? `Trường ${f.label} phải là số nguyên`
            : kind === 'int32' ? `Trường ${f.label} vượt giới hạn số nguyên (tối đa 2147483647)`
            : kind === 'decimal-max' ? `Trường ${f.label} vượt giới hạn số thập phân (tối đa 79228162514264337593543950335)`
            : kind === 'precision' ? `Trường ${f.label} có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập`
            : `Trường ${f.label} phải là số không âm`,
          );
          return;
        }
      }
    }
    setSaving(true);
    setError('');
    try {
      const entity: Record<string, unknown> = editing && editingBase ? { ...editingBase } : {};
      for (const f of config.formFields ?? []) {
        const v = form[f.name] ?? '';
        // dot-2121 (partial-fix76): validate ở trên dùng v.trim()
        // nên echo khoảng trắng (prefill scalarFormText từ bản ghi,
        // vd px int? trống) từng qua rồi Number(' ')=0 ghi thứ tự/
        // mã 0 giả thay null; text toàn khoảng trắng cũng gửi ' '
        // thay null. Số dùng bản trim, text thật giữ nguyên đệm.
        entity[f.name] = f.type === 'number'
          ? (v.trim() === '' ? null : Number(v.trim()))
          : v.trim() === '' ? null : v;
      }
      const params: Record<string, unknown> = { [config.entityParam ?? 'entity']: entity };
      if (editing && config.keyParam && config.keyField) {
        params[config.keyParam] = editing[config.keyField];
        // Một số submit gốc nhận khóa ngay trong entity (vd AntibioticType Id).
        entity[config.keyField] = editing[config.keyField];
      }
      await callParity(config.submitEndpoint, params);
      setNotice(editing ? 'Đã lưu thay đổi.' : 'Đã tạo mới.');
      setFormOpen(false);
      await load(page, keyword, filters);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu thất bại'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Row) {
    if (!config.deleteEndpoint || !config.keyParam || !config.keyField) return;
    if (!window.confirm(config.deleteLabel ?? 'Xóa bản ghi này?')) return;
    setNotice('');
    setError('');
    try {
      const data = await callParity(config.deleteEndpoint, { [config.keyParam]: row[config.keyField] });
      // dot-1443: Bill/Abandonzt API trả chuỗi lỗi trong data kèm SUCCESS
      // (gốc Web trả Error(result)); chuỗi không rỗng = thất bại thật.
      if (typeof data === 'string' && data.trim() !== '') throw new Error(data);
      setNotice(config.deleteNotice ?? 'Đã xóa.');
      await load(page, keyword, filters);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xóa thất bại'));
    }
  }

  async function loadDetail(row: Row) {
    if (!config.detail) return;
    const my = ++detailSeq.current;
    setDetailRow(row);
    setDetailRows([]);
    setDetailError('');
    setDetailLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(config.detail.params).map(([param, field]) => [param, row[field]]),
      );
      const data = await callParity<unknown>(config.detail.endpoint, params);
      if (my !== detailSeq.current) return;
      // dot-2180: dòng chi tiết rác fail-closed như danh sách chính.
      setDetailRows(parityListState(data).rows);
    } catch (e) {
      if (my === detailSeq.current) {
        setDetailError(friendlyErrorMessage(e, 'Không tải được chi tiết'));
      }
    } finally {
      if (my === detailSeq.current) setDetailLoading(false);
    }
  }

  async function runRowAction(
    row: Row,
    action: ParityRowAction,
    reload: () => Promise<void> = () => load(page, keyword, filters),
  ) {
    const params: Record<string, unknown> = {
      ...(action.fixedParams ?? {}),
      [action.keyParam]: row[action.keyField],
    };
    let value = '';
    if (action.prompt) {
      const entered = window.prompt(action.prompt.label);
      if (entered === null) return;
      value = entered.trim();
      if (!value) {
        setError('Vui lòng nhập giá trị trước khi thực hiện.');
        return;
      }
      if (action.prompt.maxLength && value.length > action.prompt.maxLength) {
        setError(`Giá trị tối đa ${action.prompt.maxLength} ký tự.`);
        return;
      }
      if (action.prompt.type === 'date') {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        const d = m ? new Date(`${value}T00:00:00Z`) : null;
        if (!m || !d || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
          setError('Ngày phải đúng định dạng năm-tháng-ngày (ví dụ: 2030-12-31).');
          return;
        }
      }
      params[action.prompt.param] = value;
    }
    if (!window.confirm(action.confirmLabel.replace('{value}', value))) return;
    setNotice('');
    setError('');
    try {
      const data = await callParity(action.endpoint, params);
      // Như dot-1443: chuỗi lỗi trong data kèm SUCCESS là thất bại thật.
      if (typeof data === 'string' && data.trim() !== '') throw new Error(data);
      setNotice(action.notice);
      await reload();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Thực hiện thất bại'));
    }
  }

  function rowActionButtons(
    row: Row,
    actions: ParityRowAction[] | undefined,
    reload?: () => Promise<void>,
  ) {
    return (actions ?? [])
      .filter(
        (a) =>
          // dot-2063: trạng thái rác (mảng ['1']/bool/object) không
          // khớp when để hiện nút ghi; whenEmpty chỉ rỗng thật
          // (null/undefined/chuỗi trắng) — mảng [''] không còn đếm
          // là trống để hiện nút bổ sung ghi đè.
          (!a.when || a.when.values.includes(identityText(row[a.when.field]))) &&
          (!a.whenEmpty ||
            row[a.whenEmpty] === null ||
            row[a.whenEmpty] === undefined ||
            (typeof row[a.whenEmpty] === 'string' &&
              (row[a.whenEmpty] as string).trim() === '')),
      )
      .map((a) => (
        <button
          key={`${a.endpoint}-${a.label}`}
          type="button"
          className="text-teal-700 underline"
          onClick={() => void runRowAction(row, a, reload)}
        >
          {a.label}
        </button>
      ));
  }

  const columns = [
    ...config.columns.map((c) => ({
      key: c.key,
      header: c.header,
      align: c.align,
      render: (row: Row) => displayValue(row, c),
    })),
    ...(config.formFields || config.deleteEndpoint || config.rowActions?.length || config.detail
      ? [
          {
            key: '__actions',
            header: 'Thao tác',
            render: (row: Row) => (
              <span className="flex flex-wrap gap-2">
                {config.detail ? (
                  <button type="button" className="text-blue-700 underline" onClick={() => void loadDetail(row)}>
                    Chi tiết
                  </button>
                ) : null}
                {config.formFields ? (
                  <button type="button" className="text-blue-700 underline" onClick={() => void openEdit(row)}>
                    Sửa
                  </button>
                ) : null}
                {config.deleteEndpoint &&
                (!config.deleteWhen ||
                  config.deleteWhen.values.includes(identityText(row[config.deleteWhen.field]))) ? (
                  <button type="button" className="text-red-700 underline" onClick={() => void remove(row)}>
                    {config.deleteButtonLabel ?? 'Xóa'}
                  </button>
                ) : null}
                {rowActionButtons(row, config.rowActions)}
              </span>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-3">
        {config.hideSearch ? null : (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-700">Từ khóa</span>
            <input
              className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
              value={keyword}
              placeholder={config.searchPlaceholder ?? 'Tìm kiếm'}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void load(1, keyword, filters);
              }}
            />
          </label>
        )}
        {(config.filters ?? []).map((f) => (
          <label key={f.name} className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-700">{f.label}</span>
            {f.type === 'text' || f.type === 'date' ? (
              <input
                className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
                type={f.type}
                value={filters[f.name] ?? ''}
                placeholder={f.placeholder}
                onChange={(e) => setFilters({ ...filters, [f.name]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void load(1, keyword, filters);
                }}
              />
            ) : (
            <select
              className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
              value={filters[f.name] ?? ''}
              onChange={(e) => {
                const next = { ...filters, [f.name]: e.target.value };
                // dot-1622: đổi filter nguồn (kho hiện tại) thì giá trị
                // phụ thuộc cũ (rkbm đích cấp dưới kho cũ) không còn
                // hợp lệ — xóa và nạp lại options theo nguồn mới.
                const dependents = (config.filters ?? []).filter(
                  (d) => d.optionsEndpoint && Object.values(d.optionsParamsFromFilter ?? {}).includes(f.name),
                );
                for (const d of dependents) next[d.name] = '';
                setFilters(next);
                for (const d of dependents) {
                  const oseq = (optionsSeqRef.current[d.name] ?? 0) + 1;
                  optionsSeqRef.current[d.name] = oseq;
                  const isLatestOptions = () => optionsSeqRef.current[d.name] === oseq;
                  const fromFilter = Object.fromEntries(
                    Object.entries(d.optionsParamsFromFilter ?? {}).map(([param, source]) => [
                      param,
                      next[source] ?? '',
                    ]),
                  );
                  void fetchParityOptions(
                    d.optionsEndpoint!,
                    { ...(d.optionsParams ?? {}), ...fromFilter },
                    d.idField ?? 'id',
                    d.textField ?? 'text',
                  )
                    .then((opts) => {
                      if (isLatestOptions()) setOptions((prev) => ({ ...prev, [d.name]: opts }));
                    })
                    .catch(() => {
                      if (isLatestOptions()) setOptions((prev) => ({ ...prev, [d.name]: [] }));
                    });
                }
                void load(1, keyword, next);
              }}
            >
              {(f.options ?? options[f.name] ?? []).length === 0 ? (
                <option value="">
                  {f.optionsEndpoint && options[f.name]
                    ? (f.emptyOptionsLabel ?? 'Chưa có kho được gán')
                    : 'Đang tải…'}
                </option>
              ) : (f.emptyOptionLabel || !(filters[f.name] ?? '')) &&
                !(f.options ?? []).some((o) => o.value === '') ? (
                // dot-1603: filter không mặc định (vd nhà thuốc đích rkbm
                // xuat-kho) phải hiện ô trống bắt buộc chọn; trước đây
                // select hiện phần tử đầu trong khi state vẫn '' nên
                // không chọn lại được chính phần tử đầu đó.
                // dot-1670: filter khai emptyOptionLabel (không bắt buộc,
                // rỗng = bỏ lọc) giữ option rỗng cả sau khi đã chọn để
                // quay lại 'Tất cả…' được; rkbm không khai nên chọn xong
                // option 'Vui lòng chọn' vẫn biến mất như cũ.
                <option value="">{f.emptyOptionLabel ?? 'Vui lòng chọn'}</option>
              ) : null}
              {(f.options ?? options[f.name] ?? []).map((o) => (
                <option key={o.value} value={o.value}>
                  {f.optionsEndpoint ? `${o.label} (${o.value})` : o.label}
                </option>
              ))}
            </select>
            )}
          </label>
        ))}
        <AppButton onClick={() => void load(1, keyword, filters)}>Tìm</AppButton>
        {config.formFields ? (
          <AppButton variant="secondary" onClick={openCreate}>
            Thêm mới
          </AppButton>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>
      ) : null}

      {formOpen && config.formFields ? (
        <div className="mt-4 rounded-md border border-slate-200 p-4">
          <h2 className="text-base font-semibold text-slate-900">{editing ? 'Sửa bản ghi' : 'Thêm mới'}</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {config.formFields.map((f) => (
              <label key={f.name} className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">
                  {f.label}
                  {f.required ? ' *' : ''}
                </span>
                {f.type === 'select' || f.optionsEndpoint ? (
                  <select
                    className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
                    required={f.required}
                    value={form[f.name] ?? ''}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  >
                    <option value="">Chưa chọn</option>
                    {(f.options ?? options[f.name] ?? []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
                    type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                    min={f.type === 'number' ? 0 : undefined}
                    step={f.type === 'number' ? (f.step ?? 'any') : undefined}
                    required={f.required}
                    value={form[f.name] ?? ''}
                    placeholder={f.placeholder}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  />
                )}
              </label>
            ))}
          </div>
          <div className="mt-4 flex gap-3">
            <AppButton loading={saving} onClick={() => void submit()}>
              Lưu
            </AppButton>
            <AppButton variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </AppButton>
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <AppTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyTitle={config.emptyTitle ?? 'Chưa có dữ liệu'}
          emptyDescription="Không có bản ghi nào khớp điều kiện lọc."
          getRowKey={(row, i) => identityText(row[config.rowKey]) || String(i)}
        />
      </div>

      {config.footerSums && !loading && rows.length > 0 ? (
        <p className="mt-3 text-sm font-semibold text-slate-800">
          {config.footerSums.label} (trang hiện tại):{' '}
          {config.footerSums.keys
            .map((key) => {
              const col = config.columns.find((c) => c.key === key);
              return `${col?.header ?? key}: ${formatCellValue(footerSum(rows, key), key)}`;
            })
            .join(' · ')}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <span>
          Tổng {total} bản ghi{config.paged ? ` — trang ${page}/${totalPages}` : ''}
        </span>
        {config.paged ? (
          <>
            <AppButton variant="secondary" disabled={page <= 1 || loading} onClick={() => void load(page - 1, keyword, filters)}>
              Trang trước
            </AppButton>
            <AppButton variant="secondary" disabled={page >= totalPages || loading} onClick={() => void load(page + 1, keyword, filters)}>
              Trang sau
            </AppButton>
          </>
        ) : null}
      </div>
      {config.note ? <p className="mt-2 text-sm text-slate-500">{config.note}</p> : null}
      {config.detail ? (
        <div className="mt-6">
          <h2 className="text-base font-semibold text-slate-900">
            {config.detail.title}
            {detailRow && config.detail.labelField && identityText(detailRow[config.detail.labelField])
              ? ` — ${identityText(detailRow[config.detail.labelField])}`
              : ''}
          </h2>
          {!detailRow ? (
            <p className="mt-2 text-sm text-slate-500">Chọn Chi tiết ở một dòng phía trên để xem danh sách chi tiết.</p>
          ) : (
            <>
              {detailError ? (
                <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                  {detailError}
                </p>
              ) : null}
              <div className="mt-3">
                <AppTable
                  columns={[
                    ...config.detail.columns.map((c) => ({
                      key: c.key,
                      header: c.header,
                      align: c.align,
                      render: (row: Row) => displayValue(row, c),
                    })),
                    ...(config.detail.rowActions?.length
                      ? [
                          {
                            key: '__detail_actions',
                            header: 'Thao tác',
                            render: (row: Row) => (
                              <span className="flex flex-wrap gap-2">
                                {rowActionButtons(row, config.detail!.rowActions, () =>
                                  detailRow ? loadDetail(detailRow) : Promise.resolve(),
                                )}
                              </span>
                            ),
                          },
                        ]
                      : []),
                  ]}
                  rows={detailRows}
                  loading={detailLoading}
                  emptyTitle={config.detail.emptyTitle ?? 'Chưa có chi tiết'}
                  emptyDescription="Dòng đã chọn không có chi tiết nào."
                  getRowKey={(row, i) => identityText(row[config.detail!.rowKey]) || String(i)}
                />
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
