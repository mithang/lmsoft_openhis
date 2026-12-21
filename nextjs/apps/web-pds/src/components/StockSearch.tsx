'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { STOCK_BY_PHARMACY_WAITING, toDeptDisplayRows } from '@/lib/pds-api';
import { intParamOf } from '@/lib/int-param';
import { identityText, numericIdText } from '@/lib/identity-text';

/**
 * Tra cứu tồn kho thuốc — dữ liệu THẬT qua BFF /api/pds/stock (dot-73 #82).
 * Pattern Willow Inventory / PIS: tồn theo 3 trục kho → thuốc → (lô/hạn);
 * 2 cảnh báo đọc được ngay trên bảng (sắp hết hàng = khả dụng <= ngưỡng).
 * FEFO là quy tắc sắp xếp hiển thị — NHƯNG API không trả lô/hạn dùng nên
 * trang này KHÔNG sắp xếp FEFO được và KHÔNG có lịch sử nhập/xuất của lô
 * (ghi rõ ở cuối trang + trong response `notes`).
 * Bấm "Xem" 1 dòng → chi tiết thuốc + bộ phận nhà thuốc đã ủy quyền cho thuốc
 * đó (qua /api/pds/pharmacy-departments, ypId thật từ danh mục).
 */
export interface StockRow {
  ypCode: string;
  ypmc: string;
  lyyf: string;
  lyyfmc: string;
  kscl: number;
  djsl: number;
  kysl: number;
  ypId: number | null;
  ypgg: string | null;
  zxdw: string | null;
  ycmc: string | null;
  lsj: number | null;
  py: string | null;
}

export interface StockPage {
  rows: StockRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  kho: { code: string; name: string };
  pharmacies: { code: string; name: string }[];
  counts: { medicinesTotal: number; stockRows: number; low: number; zero: number; frozen: number };
  lowThreshold: number;
  notes: string[];
}

export interface DeptRow {
  yfbmId: number | null;
  yfbmmc: string | null;
  yfbmCode: string | null;
  mzzybz: string | null;
  yjbmjb: number | null;
  ksCode: string | null;
  zt: string | null;
}

const PAGE_SIZE = 15;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const safeInt = (v: unknown, min: number, max?: number): number | null =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && (max === undefined || v <= max)
    ? v
    : null;
const textOrNull = (v: unknown): string | null => identityText(v) || null;

/**
 * dot-2127 (partial-fix81): StockSearch là điểm total/page/rows trần
 * còn sót mẫu medicinePageState dot-2105 — response BFF lệch kiểu
 * runtime (rows không phải mảng/dòng null, total/page/totalPages
 * Infinity/âm/lẻ/chuỗi, kho/counts null, pharmacies/notes phần tử
 * object) từng cast thẳng `as StockPage` rồi crash render
 * (data.kho.code, counts.*, kscl.toLocaleString, notes.map) hoặc
 * hiện phân trang giả. Spec đối chiếu: DrugStockInfo gốc
 * (StockQueryResponseDTO.cs) kscl/djsl/kysl là int, ypCode/ypmc/
 * lyyf/lyyfmc string; BFF paginateRows total = rows.length,
 * totalPages = ceil(total/pageSize), page kẹp [1,totalPages],
 * lowThreshold int 0..10000 (zod route stock). Dòng thiếu mã thuốc
 * hoặc lượng tồn không phải số nguyên an toàn bị loại như dòng
 * hỏng (không bịa tồn 0); total hỏng lùi số dòng thật và khi đó
 * mới tin totalPages thật, còn lại totalPages suy từ total.
 * Trả null khi payload không phải object hoặc rows không phải mảng
 * để caller báo lỗi tường minh thay vì bảng rỗng giả.
 *
 * dot-2152 (partial-fix106, verify146): pharmacies/notes còn nuốt
 * payload lạ thành rỗng giả sau dot-2127 — pharmacies không phải
 * mảng/phần tử rác/thiếu mã/trùng mã bị lọc thành [] rồi select
 * hiện "Chưa có kho được gán" trong khi bảng vẫn có tồn của kho,
 * notes lạ bị lọc mất ghi chú giới hạn dữ liệu. Spec đối chiếu:
 * .NET PDS.API PharmacyDrugStorage/PharmacyDepartmentList SUCCESS
 * kèm data = GetUserPharmacyDepartmentList (List), BFF
 * /api/pds/stock ok:true luôn trả pharmacies =
 * toSelectOptions(...).map({code, name}) (mảng object, code chuỗi
 * không rỗng đã khử trùng, name chuỗi không rỗng label||value;
 * user chưa gán kho + không gửi yfbm thì 422, [] chỉ còn khi gửi
 * yfbm tường minh) và notes mảng 3 chuỗi cố định không rỗng.
 * Nên pharmacies/notes lệch shape đó là payload hỏng -> null
 * (caller hiện lỗi), [] pharmacies thật giữ nguyên.
 *
 * dot-2154 (partial-fix108, verify148): kho/counts còn nuốt payload
 * lạ thành rỗng/0 giả sau dot-2127/2152 — kho lệch kiểu thành
 * {code:'',name:''} (hiện "Kho ()" và không đồng bộ select), counts
 * lệch kiểu/thiếu field thành 0 ("0 thuốc danh mục · 0 sắp hết"
 * giả trong khi bảng có tồn thật). Spec đối chiếu: BFF
 * /api/pds/stock ok:true luôn trả kho = {code: yfbm, name} với
 * yfbm chuỗi không rỗng (regex query hoặc kho đầu danh sách user;
 * chưa gán kho thì 422) và name luôn chuỗi (có thể '' khi kho gửi
 * tường minh không nằm trong danh sách và chưa có dòng tồn), counts
 * = 5 số nguyên không âm suy từ medicines/stockRows/joined.length
 * và filter. Nên kho/counts lệch shape đó là payload hỏng -> null
 * (caller hiện lỗi tường minh); name '' thật và counts 0 thật giữ
 * nguyên. rows/total/page/lowThreshold giữ hành vi dot-2127.
 */
export function stockPageState(
  raw: unknown,
  requestedPage: unknown,
  requestedThreshold: unknown,
): StockPage | null {
  if (!isRecord(raw) || !Array.isArray(raw.rows)) return null;
  const rows: StockRow[] = [];
  for (const r of raw.rows) {
    if (!isRecord(r)) continue;
    const ypCode = identityText(r.ypCode);
    const kscl = safeInt(r.kscl, Number.MIN_SAFE_INTEGER);
    const djsl = safeInt(r.djsl, Number.MIN_SAFE_INTEGER);
    const kysl = safeInt(r.kysl, Number.MIN_SAFE_INTEGER);
    if (!ypCode || kscl === null || djsl === null || kysl === null) continue;
    const ypIdText = numericIdText(r.ypId);
    rows.push({
      ypCode,
      ypmc: identityText(r.ypmc),
      lyyf: identityText(r.lyyf),
      lyyfmc: identityText(r.lyyfmc),
      kscl,
      djsl,
      kysl,
      ypId: ypIdText === '' ? null : Number(ypIdText),
      ypgg: textOrNull(r.ypgg),
      zxdw: textOrNull(r.zxdw),
      ycmc: textOrNull(r.ycmc),
      lsj: typeof r.lsj === 'number' && Number.isFinite(r.lsj) ? r.lsj : null,
      py: textOrNull(r.py),
    });
  }
  const pageSize = safeInt(raw.pageSize, 1, 100) ?? PAGE_SIZE;
  const validTotal = safeInt(raw.total, 0);
  const total = validTotal !== null ? Math.max(validTotal, rows.length) : rows.length;
  const derivedPages = Math.max(1, Math.ceil(total / pageSize));
  const totalPages = validTotal !== null ? derivedPages : (safeInt(raw.totalPages, 1) ?? derivedPages);
  const wantedPage = safeInt(raw.page, 1) ?? safeInt(requestedPage, 1) ?? 1;
  // dot-2154: kho/counts fail-closed (xem comment trên) — không
  // biến kho lệch kiểu thành mã rỗng, counts hỏng thành 0 giả.
  if (!isRecord(raw.kho) || typeof raw.kho.code !== 'string' || typeof raw.kho.name !== 'string') {
    return null;
  }
  const kho = { code: identityText(raw.kho.code), name: raw.kho.name.trim() };
  if (kho.code === '') return null;
  // dot-2152: pharmacies/notes fail-closed (xem comment trên) —
  // không lọc phần tử rác thành danh sách kho/ghi chú rỗng giả.
  if (!Array.isArray(raw.pharmacies) || !Array.isArray(raw.notes)) return null;
  if (raw.notes.some((n) => typeof n !== 'string' || n.trim() === '')) return null;
  const pharmacies: { code: string; name: string }[] = [];
  const seenPharmacyCodes = new Set<string>();
  for (const p of raw.pharmacies) {
    if (!isRecord(p)) return null;
    const code = identityText(p.code);
    if (
      typeof p.code !== 'string' ||
      code === '' ||
      seenPharmacyCodes.has(code) ||
      typeof p.name !== 'string' ||
      p.name.trim() === ''
    ) {
      return null;
    }
    seenPharmacyCodes.add(code);
    pharmacies.push({ code, name: p.name.trim() });
  }
  if (!isRecord(raw.counts)) return null;
  const countsRaw = raw.counts;
  const medicinesTotal = safeInt(countsRaw.medicinesTotal, 0);
  const stockRowsCount = safeInt(countsRaw.stockRows, 0);
  const lowCount = safeInt(countsRaw.low, 0);
  const zeroCount = safeInt(countsRaw.zero, 0);
  const frozenCount = safeInt(countsRaw.frozen, 0);
  if (
    medicinesTotal === null ||
    stockRowsCount === null ||
    lowCount === null ||
    zeroCount === null ||
    frozenCount === null
  ) {
    return null;
  }
  return {
    rows,
    total,
    page: Math.min(wantedPage, totalPages),
    pageSize,
    totalPages,
    kho,
    pharmacies,
    counts: {
      medicinesTotal,
      stockRows: stockRowsCount,
      low: lowCount,
      zero: zeroCount,
      frozen: frozenCount,
    },
    lowThreshold:
      safeInt(raw.lowThreshold, 0, 10000) ?? safeInt(requestedThreshold, 0, 10000) ?? 10,
    notes: (raw.notes as string[]).map((n) => n.trim()),
  };
}

/**
 * dot-2127: cùng endpoint pharmacy-departments, PharmacyDeptSearch
 * đã guard rows/notes dot-2066 nhưng nhánh Xem chi tiết ở đây còn
 * `json.rows ?? []` trần — rows không phải mảng/phần tử null/object
 * field từng crash toDeptDisplayRows/render. Chuẩn hoá như mẫu đó.
 *
 * dot-2153 (partial-fix107, verify147): chuẩn hoá dot-2127 vẫn nuốt
 * payload lạ thành rỗng/thiếu giả — rows không phải mảng trả [],
 * phần tử rác bị lọc bỏ, caller hiện "chưa được ủy quyền cho dược
 * nào (rỗng thật)" hoặc đếm thiếu. Spec đối chiếu: .NET PDS.API
 * PharmacyDepartment/EmpowermentPharmacyDepartmentQuery SUCCESS kèm
 * data = SelectEmpowermentYfbmByYp (List, rỗng thật khi chưa ủy
 * quyền); BFF /api/pds/pharmacy-departments ok:true luôn trả
 * rows = departments từ typedRows(PharmacyDeptSchema) — mảng
 * object, total = rows.length. PharmacyDeptSearch cùng endpoint đã
 * fail-closed dot-2150. Nên rows không phải mảng object là payload
 * hỏng -> null (caller hiện lỗi tường minh), [] thật giữ nguyên;
 * field trong dòng object vẫn chuẩn hoá như dot-2127 (schema BFF
 * cho phép null/thiếu từng field, không bịa danh tính).
 */
export function stockDeptRows(raw: unknown): DeptRow[] | null {
  if (!Array.isArray(raw) || raw.some((r) => !isRecord(r))) return null;
  return (raw as Record<string, unknown>[]).map((r) => {
    const yfbmIdText = numericIdText(r.yfbmId);
    return {
      yfbmId: yfbmIdText === '' ? null : Number(yfbmIdText),
      yfbmmc: textOrNull(r.yfbmmc),
      yfbmCode: textOrNull(r.yfbmCode),
      mzzybz: textOrNull(r.mzzybz),
      yjbmjb: safeInt(r.yjbmjb, Number.MIN_SAFE_INTEGER),
      ksCode: textOrNull(r.ksCode),
      zt: textOrNull(r.zt),
    };
  });
}

export function StockSearch() {
  // dot-1487: kho động theo phiên — rỗng = BFF lấy kho đầu danh sách user.
  const [yfbm, setYfbm] = useState('');
  const [keyword, setKeyword] = useState('');
  // dot-1959: applied snapshot đủ 4 lọc — phân trang dùng bộ lọc đã nộp,
  // không trộn kho/lowOnly/ngưỡng đang sửa dở với từ khóa đã nộp.
  const [applied, setApplied] = useState({ yfbm: '', keyword: '', lowOnly: false, lowThreshold: 10 });
  const [lowOnly, setLowOnly] = useState(false);
  // dot-2101: ngưỡng giữ dạng chữ để guard đúng spec BFF (int
  // 0..10000) — state số cũ qua Number() trần nên gõ 1e3 thành
  // 1000 im lặng, 1.5/20000 gửi đi rồi BFF 400 chung chung.
  const [lowThreshold, setLowThreshold] = useState('10');
  const [data, setData] = useState<StockPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<StockRow | null>(null);
  const [depts, setDepts] = useState<DeptRow[] | null>(null);
  const [deptLoading, setDeptLoading] = useState(false);
  const [deptError, setDeptError] = useState<string | null>(null);
  /** Tab chi tiết thuốc 360° (#112, dot-106): 'depts' = nhà thuốc cấp phát, 'stock' = tồn kho theo nhà thuốc. */
  const [activeTab, setActiveTab] = useState<'depts' | 'stock'>('depts');
  const seqRef = useRef(0);
  const deptSeqRef = useRef(0);

  const load = useCallback(async (fb: string, q: string, low: boolean, th: number, p: number) => {
    const seq = ++seqRef.current;
    const isLatest = () => seq === seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        ...(fb ? { yfbm: fb } : {}),
        keyword: q,
        lowOnly: low ? '1' : '0',
        lowThreshold: String(th),
        page: String(p),
        pageSize: String(PAGE_SIZE),
      });
      const res = await fetch(`/api/pds/stock?${qs.toString()}`);
      const json = (await res.json()) as { ok?: unknown; error?: unknown } & Record<string, unknown>;
      if (!isLatest()) return;
      // dot-2127: guard toàn bộ payload qua stockPageState (mẫu
      // medicinePageState dot-2105) thay cast `as StockPage` trần.
      const state = json?.ok === true ? stockPageState(json, p, th) : null;
      if (!res.ok || !state) setError(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : 'Không tải được tồn kho');
      else {
        setData(state);
        if (!fb && state.kho.code) setYfbm(state.kho.code);
      }
    } catch {
      if (isLatest()) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (isLatest()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('', '', false, 10, 1);
  }, [load]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-2101: chỉ nguyên thập phân thuần 0..10000 như BFF stock
    // (intParamOf + zod int/min/max) — hex/scientific/lẻ/vượt trần
    // chặn tại client kèm nhãn, không nộp lọc giả/400 chung.
    const th = intParamOf(lowThreshold, NaN);
    if (!Number.isInteger(th) || th < 0 || th > 10000) {
      setError('Ngưỡng sắp hết phải là số nguyên từ 0 đến 10000');
      return;
    }
    setApplied({ yfbm, keyword, lowOnly, lowThreshold: th });
    deptSeqRef.current += 1;
    setSelected(null);
    setDepts(null);
    void load(yfbm, keyword, lowOnly, th, 1);
  }

  function onPage(p: number) {
    void load(applied.yfbm, applied.keyword, applied.lowOnly, applied.lowThreshold, p);
  }

  async function onViewDetail(row: StockRow) {
    // dot-1959: seq guard — bấm Xem dòng A rồi B, response A về sau không
    // được đè bộ phận nhà thuốc của B; nộp tìm kiếm mới cũng vô hiệu hóa.
    const seq = ++deptSeqRef.current;
    const isLatest = () => seq === deptSeqRef.current;
    setSelected(row);
    setDepts(null);
    setDeptError(null);
    setActiveTab('depts');
    if (row.ypId == null) return;
    setDeptLoading(true);
    try {
      const res = await fetch(`/api/pds/pharmacy-departments?ypId=${row.ypId}`);
      const json = (await res.json()) as { ok?: unknown; error?: unknown; rows?: unknown };
      if (!isLatest()) return;
      // dot-2153: ok:true mà rows lệch spec -> lỗi tường minh,
      // không hiện "chưa được ủy quyền (rỗng thật)" giả.
      const deptRows = json?.ok === true ? stockDeptRows(json.rows) : null;
      if (!res.ok || !deptRows) setDeptError(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : 'Không tải được bộ phận nhà thuốc');
      else setDepts(deptRows);
    } catch {
      if (isLatest()) setDeptError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (isLatest()) setDeptLoading(false);
    }
  }

  const khoName = data?.kho.name ?? '';
  const threshold = data?.lowThreshold ?? applied.lowThreshold;

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Kho / nhà thuốc
            <select
              value={yfbm}
              onChange={(e) => setYfbm(e.target.value)}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              {(data?.pharmacies ?? []).length === 0 ? (
                <option value="">{data ? 'Chưa có kho được gán' : 'Đang tải…'}</option>
              ) : null}
              {(data?.pharmacies ?? []).map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa (tên / mã / chữ đầu phiên âm)
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Ví dụ: Hong hoa, 01002022"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={(e) => setLowOnly(e.target.checked)}
              className="h-5 w-5 accent-teal-700"
            />
            Chỉ thuốc sắp hết hàng (khả dụng ≤ ngưỡng)
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Ngưỡng sắp hết (đơn vị nhỏ nhất)
            <input
              type="number"
              min={0}
              max={10000}
              step={1}
              value={lowThreshold}
              onChange={(e) => setLowThreshold(e.target.value)}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang tải…' : 'Tra cứu tồn kho'}
          </AppButton>
        </div>
      </form>

      {error ? (
        <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800" data-testid="stock-error">
          {error}
        </div>
      ) : null}

      {data && !error ? (
        <div className="mt-4">
          <p className="text-sm text-slate-700" data-testid="stock-summary">
            Kho <strong>{khoName}</strong> ({data.kho.code}) — tổng {data.counts.stockRows} thuốc có bản ghi tồn
            trong {data.counts.medicinesTotal} thuốc danh mục · {data.counts.low} sắp hết (≤ {threshold}) ·{' '}
            {data.counts.zero} hết hàng · {data.counts.frozen} có số đóng băng.
          </p>
          <p className="mt-1 text-sm text-slate-600" data-testid="stock-pageinfo">
            Trang {data.page} / {data.totalPages} — tổng {data.total} dòng khớp lọc.
          </p>
          <div className="mt-3">
            <AppTable<StockRow>
              caption="Danh sách tồn kho thuốc"
              columns={[
                { key: 'ypCode', header: 'Mã thuốc', render: (r) => <span className="whitespace-nowrap font-mono">{r.ypCode}</span> },
                {
                  key: 'ypmc',
                  header: 'Tên thuốc',
                  render: (r) => (
                    <span>
                      {r.ypmc}
                      {r.kysl === 0 ? (
                        <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Hết hàng</span>
                      ) : r.kysl <= threshold ? (
                        <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Sắp hết</span>
                      ) : null}
                    </span>
                  ),
                },
                { key: 'ypgg', header: 'Quy cách thuốc', render: (r) => r.ypgg ?? '—' },
                { key: 'zxdw', header: 'Đơn vị nhỏ nhất', render: (r) => r.zxdw ?? '—' },
                { key: 'kscl', header: 'Tồn kho', align: 'right', render: (r) => r.kscl.toLocaleString('vi-VN') },
                { key: 'djsl', header: 'Đóng băng', align: 'right', render: (r) => r.djsl.toLocaleString('vi-VN') },
                { key: 'kysl', header: 'Khả dụng', align: 'right', render: (r) => r.kysl.toLocaleString('vi-VN') },
                {
                  key: 'detail',
                  header: '',
                  render: (r) => (
                    <AppButton type="button" variant="secondary" onClick={() => void onViewDetail(r)}>
                      Xem
                    </AppButton>
                  ),
                },
              ]}
              rows={data.rows}
              loading={loading}
              emptyTitle="Không có thuốc nào khớp lọc"
              emptyDescription={
                lowOnly
                  ? 'Không có thuốc nào khả dụng dưới ngưỡng ở kho này — không phải lỗi.'
                  : 'Kho này chưa có bản ghi tồn cho thuốc khớp lọc, hoặc từ khóa không khớp tên/mã thuốc nào.'
              }
              getRowKey={(r) => `${r.lyyf}:${r.ypCode}`}
            />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <AppButton type="button" variant="secondary" disabled={data.page <= 1 || loading} onClick={() => onPage(data.page - 1)}>
              Trước
            </AppButton>
            <AppButton
              type="button"
              variant="secondary"
              disabled={data.page >= data.totalPages || loading}
              onClick={() => onPage(data.page + 1)}
            >
              Sau
            </AppButton>
          </div>
        </div>
      ) : null}

      {selected ? (
        <section aria-label="Chi tiết thuốc" className="mt-6 rounded-md border border-slate-200 bg-white p-4" data-testid="stock-detail">
          <h2 className="text-lg font-bold text-slate-900">
            {selected.ypmc} <span className="font-mono text-sm font-normal text-slate-600">({selected.ypCode})</span>
          </h2>
          <dl className="mt-2 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <div>
              <dt className="font-medium">Quy cách thuốc</dt>
              <dd>{selected.ypgg ?? '—'}</dd>
            </div>
            <div>
              <dt className="font-medium">Đơn vị nhỏ nhất</dt>
              <dd>{selected.zxdw ?? '—'}</dd>
            </div>
            <div>
              <dt className="font-medium">Tên nhà máy dược</dt>
              <dd className="break-words">{selected.ycmc ?? '—'}</dd>
            </div>
            <div>
              <dt className="font-medium">Giá bán lẻ</dt>
              <dd>{selected.lsj == null ? '—' : selected.lsj.toLocaleString('vi-VN')}</dd>
            </div>
            <div>
              <dt className="font-medium">Tồn kho / Đóng băng / Khả dụng</dt>
              <dd>
                {selected.kscl.toLocaleString('vi-VN')} / {selected.djsl.toLocaleString('vi-VN')} /{' '}
                {selected.kysl.toLocaleString('vi-VN')}
              </dd>
            </div>
            <div>
              <dt className="font-medium">Mã thuốc nội bộ</dt>
              <dd>{selected.ypId ?? '—'}</dd>
            </div>
          </dl>
          {/* Chi tiết thuốc 360° (#112, dot-106): 2 tab trên cùng trang chi tiết 1 thuốc. */}
          <div role="tablist" aria-label="Chi tiết thuốc 360 độ" className="mt-4 flex flex-wrap gap-2 border-b border-slate-200">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'depts'}
              aria-controls="drug-detail-tab-depts"
              id="drug-detail-tab-btn-depts"
              data-testid="drug-detail-tab-depts"
              onClick={() => setActiveTab('depts')}
              className={`rounded-t-md px-3 py-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-teal-600 ${
                activeTab === 'depts' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              Nhà thuốc cấp phát{depts ? ` (${depts.length})` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stock'}
              aria-controls="drug-detail-tab-stock"
              id="drug-detail-tab-btn-stock"
              data-testid="drug-detail-tab-stock"
              onClick={() => setActiveTab('stock')}
              className={`rounded-t-md px-3 py-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-teal-600 ${
                activeTab === 'stock' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              Tồn kho theo nhà thuốc
            </button>
          </div>

          {activeTab === 'depts' ? (
            <div role="tabpanel" id="drug-detail-tab-depts" aria-labelledby="drug-detail-tab-btn-depts" data-testid="stock-depts" className="mt-3">
              <h3 className="font-semibold text-slate-900">Bộ phận nhà thuốc đã ủy quyền cho thuốc này</h3>
              {selected.ypId == null ? (
                <p className="mt-1 text-sm text-slate-600">
                  Thuốc này không có mã thuốc nội bộ trong danh mục nên chưa tra được bộ phận nhà thuốc.
                </p>
              ) : deptLoading ? (
                <p className="mt-1 text-sm text-slate-600">Đang tải bộ phận nhà thuốc…</p>
              ) : deptError ? (
                <p role="alert" className="mt-1 text-sm text-red-700">
                  {deptError}
                </p>
              ) : depts && depts.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600">
                  Thuốc này chưa được ủy quyền cho dược nào (danh sách rỗng thật — không phải lỗi).
                </p>
              ) : depts ? (
                <div className="mt-2">
                  <AppTable
                    caption="Nhà thuốc được cấp phát thuốc này"
                    columns={[
                      { key: 'yfbmmc', header: 'Bộ phận nhà thuốc', render: (r) => r.yfbmmc },
                      { key: 'yfbmCode', header: 'Mã dược', render: (r) => <span className="whitespace-nowrap font-mono">{r.yfbmCode}</span> },
                      { key: 'typeLabel', header: 'Cờ ngoại trú/nội trú', render: (r) => r.typeLabel },
                      { key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center', render: (r) => (r.yjbmjb == null ? '—' : String(r.yjbmjb)) },
                      { key: 'ksCode', header: 'Mã khoa', render: (r) => r.ksCode },
                      { key: 'zt', header: 'Trạng thái', render: (r) => (r.zt === '1' ? 'Đang dùng' : r.zt === '0' ? 'Ngừng dùng' : r.zt ? `Trạng thái ${r.zt}` : '—') },
                    ]}
                    rows={toDeptDisplayRows(depts)}
                    emptyTitle="Thuốc này chưa được ủy quyền cho dược nào"
                    emptyDescription="Danh sách rỗng thật — không phải lỗi."
                    getRowKey={(r) => r.yfbmCode}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <div role="tabpanel" id="drug-detail-tab-stock" aria-labelledby="drug-detail-tab-btn-stock" className="mt-3">
              <div
                role="status"
                data-testid="drug-stock-waiting"
                className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-slate-700"
              >
                <p className="font-semibold text-slate-900">{STOCK_BY_PHARMACY_WAITING.title}</p>
                <dl className="mt-2">
                  <div className="flex flex-wrap gap-1">
                    <dt className="font-semibold">Nguồn dữ liệu gốc:</dt>
                    <dd>{STOCK_BY_PHARMACY_WAITING.endpoint}</dd>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <dt className="font-semibold">Mở khóa bằng:</dt>
                    <dd>{STOCK_BY_PHARMACY_WAITING.unlock}</dd>
                  </div>
                </dl>
                {STOCK_BY_PHARMACY_WAITING.lines.map((line) => (
                  <p key={line.slice(0, 32)} className="mt-2">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          )}
          <p className="mt-4 text-sm text-slate-600">
            Chưa có lịch sử nhập/xuất theo lô cho thuốc này: API gốc không có điểm cuối trả lô, hạn dùng hay
            lịch sử nhập/xuất — nhập/xuất/điều chỉnh/kiểm kê là ghi, chờ quyết mở khóa ghi.
          </p>
        </section>
      ) : null}

      {data?.notes ? (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
          {data.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
