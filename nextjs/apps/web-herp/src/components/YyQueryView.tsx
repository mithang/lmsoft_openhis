'use client';

import { useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import type { ChungTuColumn } from '@/lib/chung-tu';
import { herpFallbackCellValue } from '@/lib/herp-grid-fallback';
import { identityText } from '@/lib/identity-text';
import {
  YY_TOP_CODES, YY_VARIANTS, buildYyQuery, buildYySupplierQuery,
  defaultYyValues, mapYySupplierOptions, validateYySearch,
  type YySupplierOption,
} from '@/lib/mua-hang-yy';

/**
 * Tra cứu mua hàng YY động (dot-1467): chọn mã YY -> ô tìm + cột +
 * formatter + guard đúng view QueryYY* gốc (lib/mua-hang-yy). Gốc
 * không tự tải lưới khi mở trang (//gridList()) nên trang chỉ gọi
 * YyQuery khi bấm Tra cứu; YY155/YY158 là chi tiết của dòng
 * YY154/YY157 như gốc, không phải mã chọn trực tiếp.
 *
 * dot-1483: QYBM của YY151/152/154/157 là floating selector nhà
 * cung cấp gốc (#qy hiện tên + hidden #qybm = py, nguồn
 * /Storage/GetSupplierList?key=) qua BFF StorageSupplierList —
 * chỉ gọi khi bấm/gõ vào ô như clickautotrigger/keyup gốc, không
 * tự tải khi mở trang/đổi mã; chọn dòng thì QYBM=py, ô hiện tên.
 * Sửa tay chữ trong ô thì xóa QYBM đã chọn (không gửi py cũ của
 * doanh nghiệp khác như hidden gốc còn sót). YY164 giữ ô text mã
 * doanh nghiệp như gốc.
 *
 * dot-1748: ô bảng YY qua herpFallbackCellValue như cột tường
 * minh HerpViews dot-1731 — cột khai khóa viết hoa gốc
 * (DDLX/PM/GG) còn dòng chỉ mang biến thể casing (ddlx/pm/gg)
 * thì render exact cũ trống ô dù có giá trị; exact có giá trị
 * kể cả null/0 vẫn thắng biến thể. Chỉ hiển thị: param lấy chi
 * tiết YY155/158 (row[param]) giữ exact như cũ, không case-fold
 * khóa gửi đi (verify dot-1731 mục 2).
 *
 * dot-1818: search/showDetail chưa có seq (supplier đã có) —
 * bấm Chi tiết dòng A chậm rồi dòng B nhanh thì A về muộn ghi
 * đè panel B, lỗi A cũ hiện ma kèm xóa panel B, đổi mã YY/đóng
 * panel khi đang chờ thì response cũ hiện lại dưới mã mới/tự
 * mở lại, search cũ về sau detail mới ghi đè lưới. Nay
 * querySeq dùng chung tăng đồng bộ khi dispatch (search sau
 * guard/confirm, detail kể cả nhánh thiếu param), guard cả
 * fulfilled lẫn rejected, finally chỉ lần mới nhất tắt
 * loading; đổi mã/đóng panel/guard lỗi/thiếu param tăng seq
 * vô hiệu pending cũ. Param chi tiết row[param] exact giữ
 * nguyên, không case-fold.
 */

type Row = Record<string, unknown>;

const inputCls =
  'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white';
const btn2Cls = 'min-h-[36px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700';
/** Trần dòng render của selector; gốc cuộn trong khung 300px. */
const SUPPLIER_RENDER_LIMIT = 100;

function cell(c: ChungTuColumn, v: unknown): string {
  // dot-2056: nhãn enum chỉ khớp mã scalar trim — mảng ['1'] trước
  // đây khớp giả, mã đệm ' 1 ' trượt nhãn.
  const code =
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  if (c.format && code !== '') {
    const label = c.format[code];
    if (label) return label;
  }
  return formatCellValue(v, c.key);
}

async function fetchYy(code: string, values: Record<string, string>): Promise<Row[]> {
  const qs = new URLSearchParams({ action: 'YyQuery', ...buildYyQuery(code, values) });
  const res = await fetch(`/api/herp?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as
    { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  // dot-2147: BFF spec YyQuery kind 'rows' (herp-actions) qua
  // HerpRowsSchema=pagedRows (dot-2114) nên ok:true luôn kèm data
  // là mảng dòng object, [] là rỗng thật. Trước đây data không
  // phải mảng bị nuốt thành [] giả "rỗng thật từ hệ thống gốc",
  // dòng null/số/chuỗi/mảng lồng cast trần Row[] lọt vào lưới/
  // param chi tiết. Nay fail-closed như spec + lọc dòng rác
  // (phòng lệch phiên bản BFF), [] thật giữ nguyên.
  if (!Array.isArray(json.data)) throw new Error('Dữ liệu trả về không đúng định dạng');
  return json.data.filter(
    (r): r is Row => !!r && typeof r === 'object' && !Array.isArray(r),
  );
}

async function fetchSuppliers(key: string): Promise<YySupplierOption[]> {
  const qs = new URLSearchParams(buildYySupplierQuery(key));
  const res = await fetch(`/api/herp?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as
    { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return mapYySupplierOptions(json.data);
}

function YyTable({ columns, rows, caption, detailLabel, onDetail }: {
  columns: ChungTuColumn[];
  rows: Row[];
  caption: string;
  detailLabel?: string;
  onDetail?: (row: Row) => void;
}) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-600">
            {columns.map((c) => (
              <th key={c.key} className="px-2 py-2 font-semibold">{c.label}</th>
            ))}
            {onDetail ? <th className="px-2 py-2 font-semibold">Thao tác</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="px-2 py-4 text-slate-500" colSpan={columns.length + 1}>
                Không có dữ liệu (rỗng thật từ hệ thống gốc).
              </td>
            </tr>
          ) : rows.map((r, i) => (
            <tr key={i} className="border-b border-slate-100">
              {columns.map((c) => (
                <td key={c.key} className="px-2 py-2 text-slate-800">{cell(c, herpFallbackCellValue(r, c.key))}</td>
              ))}
              {onDetail ? (
                <td className="px-2 py-2">
                  <button type="button" className={btn2Cls} onClick={() => onDetail(r)}>
                    {detailLabel ?? 'Chi tiết'}
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function YyQueryView() {
  const [code, setCode] = useState('151');
  const [values, setValues] = useState<Record<string, string>>(() => defaultYyValues('151'));
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<{ code: string; rows: Row[] } | null>(null);
  // Selector QYBM: chữ hiện trong ô (#qy gốc) tách khỏi QYBM=py đã chọn.
  const [supplierText, setSupplierText] = useState('');
  const [supplierOptions, setSupplierOptions] = useState<YySupplierOption[] | null>(null);
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [supplierError, setSupplierError] = useState('');
  const supplierTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supplierSeq = useRef(0);
  const querySeq = useRef(0);
  const variant = YY_VARIANTS[code];

  // dot-1965: sửa điều kiện tra cứu lúc search/detail đang chờ
  // thì kết quả/lỗi của bộ điều kiện cũ không hiện dưới điều
  // kiện mới: vô hiệu pending +
  // tắt loading ngay, finally lần cũ bị guard nên không kẹt/
  // không tắt loading lần tra mới. Sửa khi không chờ giữ lưới
  // đã áp như cũ (applied đệm), bấm Tra cứu mới áp điều kiện mới.
  function invalidatePendingQuery() {
    if (loading) {
      querySeq.current += 1;
      setLoading(false);
    }
  }

  function updateValue(name: string, next: string) {
    invalidatePendingQuery();
    setValues((v) => ({ ...v, [name]: next }));
  }

  function resetSupplier() {
    if (supplierTimer.current) clearTimeout(supplierTimer.current);
    supplierSeq.current += 1;
    setSupplierText('');
    setSupplierOptions(null);
    setSupplierOpen(false);
    setSupplierLoading(false);
    setSupplierError('');
  }

  function changeCode(next: string) {
    querySeq.current += 1;
    setLoading(false);
    setCode(next);
    setValues(defaultYyValues(next));
    setRows(null);
    setDetail(null);
    setError('');
    resetSupplier();
  }

  async function loadSuppliers(key: string) {
    const seq = ++supplierSeq.current;
    setSupplierLoading(true);
    setSupplierError('');
    try {
      const options = await fetchSuppliers(key);
      if (seq !== supplierSeq.current) return;
      setSupplierOptions(options);
      setSupplierOpen(true);
    } catch (e) {
      if (seq !== supplierSeq.current) return;
      setSupplierOptions(null);
      setSupplierOpen(true);
      setSupplierError(friendlyErrorMessage(e, 'Không tải được danh sách nhà cung cấp'));
    } finally {
      if (seq === supplierSeq.current) setSupplierLoading(false);
    }
  }

  // dot-1887: đóng selector (Escape/blur) phải hủy timer debounce
  // + vô hiệu lần nạp đang chờ, không thì response/timer cũ tự mở
  // lại dropdown sau khi người dùng đã đóng/rời ô.
  function closeSupplier() {
    if (supplierTimer.current) clearTimeout(supplierTimer.current);
    supplierSeq.current += 1;
    setSupplierOpen(false);
    setSupplierLoading(false);
  }

  function onSupplierText(next: string) {
    invalidatePendingQuery();
    setSupplierText(next);
    // Sửa tay = chưa chọn doanh nghiệp nào: xóa QYBM=py cũ.
    setValues((v) => (v.QYBM ? { ...v, QYBM: '' } : v));
    // dot-1887: vô hiệu lần nạp của chữ cũ + xóa danh sách cũ ngay
    // khi gõ chữ mới (như productHits dot-1870): dropdown của từ
    // khóa trước không còn hiện/chọn được (click/Enter) dưới chữ
    // đang gõ lúc chờ debounce/response, response cũ về trong khe
    // debounce không nạp lại danh sách cũ.
    supplierSeq.current += 1;
    setSupplierOptions(null);
    setSupplierError('');
    setSupplierLoading(true);
    setSupplierOpen(true);
    if (supplierTimer.current) clearTimeout(supplierTimer.current);
    supplierTimer.current = setTimeout(() => void loadSuppliers(next), 300);
  }

  function pickSupplier(option: YySupplierOption) {
    invalidatePendingQuery();
    if (supplierTimer.current) clearTimeout(supplierTimer.current);
    supplierSeq.current += 1;
    setSupplierText(option.name);
    setValues((v) => ({ ...v, QYBM: option.py }));
    setSupplierOpen(false);
    setSupplierLoading(false);
    setSupplierError('');
  }

  async function search() {
    const guard = validateYySearch(code, values);
    if (guard) { querySeq.current += 1; setLoading(false); setError(guard); return; }
    const confirmSpec = variant.confirmWhenAllEmpty;
    if (confirmSpec
      && confirmSpec.fields.every((f) => !(values[f] ?? '').trim())
      && !window.confirm(confirmSpec.message)) {
      return;
    }
    const seq = ++querySeq.current;
    setLoading(true);
    setError('');
    setDetail(null);
    try {
      const data = await fetchYy(code, values);
      if (seq !== querySeq.current) return;
      setRows(data);
    } catch (e) {
      if (seq !== querySeq.current) return;
      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      setRows(null);
    } finally {
      if (seq === querySeq.current) setLoading(false);
    }
  }

  async function showDetail(row: Row) {
    if (!variant.detail) return;
    const { code: detailCode, param } = variant.detail;
    const value = identityText(row[param]); // dot-2061: bool/object/mảng/Infinity không thành param chi tiết giả
    if (!value) {
      querySeq.current += 1;
      setLoading(false);
      setError(`Dòng đã chọn không có ${param} để lấy chi tiết YY${detailCode}`);
      return;
    }
    const seq = ++querySeq.current;
    setLoading(true);
    setError('');
    try {
      const data = await fetchYy(detailCode, { [param]: value });
      if (seq !== querySeq.current) return;
      setDetail({ code: detailCode, rows: data });
    } catch (e) {
      if (seq !== querySeq.current) return;
      setError(friendlyErrorMessage(e, 'Không tải được chi tiết'));
      setDetail(null);
    } finally {
      if (seq === querySeq.current) setLoading(false);
    }
  }

  const shownSuppliers = (supplierOptions ?? []).slice(0, SUPPLIER_RENDER_LIMIT);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu mua hàng</h1>
      <p className="mt-1 text-sm text-slate-600">
        {`YY${code} — ${variant.title}. Chọn mã tra cứu, nhập điều kiện như bản gốc rồi bấm Tra cứu.`}
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm text-slate-700">
          Mã tra cứu YY
          <select className={inputCls} value={code} onChange={(e) => changeCode(e.target.value)}>
            {YY_TOP_CODES.map((v) => (
              <option key={v} value={v}>{`YY${v} — ${YY_VARIANTS[v].title}`}</option>
            ))}
          </select>
        </label>
        {variant.searchFields.map((f) => (
          <label key={f.name} className="flex flex-col gap-1 text-sm text-slate-700">
            {f.label}{f.required ? ' *' : ''}
            {f.supplierSelector ? (
              <span
                className="relative flex flex-col"
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    closeSupplier();
                  }
                }}
              >
                <input
                  className={inputCls}
                  type="text"
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={supplierOpen}
                  aria-label="Tên doanh nghiệp"
                  placeholder={f.placeholder ?? f.label}
                  value={supplierText}
                  onFocus={() => void loadSuppliers(supplierText)}
                  onChange={(e) => onSupplierText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') closeSupplier();
                    else if (e.key === 'Enter') {
                      if (supplierOpen && shownSuppliers.length > 0) {
                        pickSupplier(shownSuppliers[0]);
                      } else {
                        void search();
                      }
                    }
                  }}
                />
                {values.QYBM ? (
                  <span className="mt-1 text-xs text-slate-500">{`Mã: ${values.QYBM}`}</span>
                ) : null}
                {supplierOpen ? (
                  <span className="absolute left-0 top-full z-20 mt-1 block max-h-[300px] w-[400px] max-w-[90vw] overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg">
                    <span className="block border-b border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">
                      Nhà cung cấp vật tư
                    </span>
                    {supplierLoading ? (
                      <span className="block px-3 py-2 text-sm text-slate-600">Đang tải…</span>
                    ) : supplierError ? (
                      <span role="alert" className="block px-3 py-2 text-sm text-red-800">
                        {supplierError}
                      </span>
                    ) : shownSuppliers.length === 0 ? (
                      <span className="block px-3 py-2 text-sm text-slate-500">
                        Không có nhà cung cấp khớp (rỗng thật từ hệ thống gốc).
                      </span>
                    ) : (
                      <>
                        {shownSuppliers.map((o, i) => (
                          <button
                            key={`${o.py}-${i}`}
                            type="button"
                            className="flex w-full gap-3 px-3 py-2 text-left text-sm hover:bg-teal-50"
                            onClick={() => pickSupplier(o)}
                          >
                            <span className="w-[45%] shrink-0 font-medium text-slate-800">{o.py}</span>
                            <span className="text-slate-700">{o.name}</span>
                          </button>
                        ))}
                        {(supplierOptions?.length ?? 0) > SUPPLIER_RENDER_LIMIT ? (
                          <span className="block px-3 py-2 text-xs text-slate-500">
                            {`Còn ${(supplierOptions?.length ?? 0) - SUPPLIER_RENDER_LIMIT} nhà cung cấp — gõ thêm để lọc.`}
                          </span>
                        ) : null}
                      </>
                    )}
                  </span>
                ) : null}
              </span>
            ) : f.type === 'select' ? (
              <select
                className={inputCls}
                value={values[f.name] ?? ''}
                onChange={(e) => updateValue(f.name, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
              >
                <option value="">Tất cả</option>
                {(f.options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : (
              <input
                className={inputCls}
                type={f.type === 'date' ? 'date' : 'text'}
                placeholder={f.placeholder ?? f.label}
                value={values[f.name] ?? ''}
                onChange={(e) => updateValue(f.name, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void search(); }}
              />
            )}
          </label>
        ))}
        <button type="button" className={btnCls} disabled={loading} onClick={() => void search()}>
          Tra cứu
        </button>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
      ) : null}
      {loading ? (
        <p role="status" className="mt-3 text-sm text-slate-600">Đang tải dữ liệu thật…</p>
      ) : null}

      {rows === null && !loading ? (
        <p className="mt-4 text-sm text-slate-600">
          Chưa tra cứu — nhập điều kiện rồi bấm Tra cứu (bản gốc cũng chỉ tải khi bấm Tra cứu).
        </p>
      ) : rows !== null ? (
        <>
          <YyTable
            columns={variant.columns}
            rows={rows}
            caption={`Tra cứu YY${code}`}
            detailLabel={variant.detail ? `Chi tiết YY${variant.detail.code}` : undefined}
            onDetail={variant.detail ? (r) => void showDetail(r) : undefined}
          />
          <p className="mt-3 text-sm text-slate-600">{rows.length} bản ghi</p>
        </>
      ) : null}

      {detail ? (
        <section className="mt-6 rounded-md border border-slate-200 p-4" aria-label="Chi tiết">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">
              {`YY${detail.code} — ${YY_VARIANTS[detail.code].title}`}
            </h2>
            <button type="button" className={btn2Cls} onClick={() => { querySeq.current += 1; setLoading(false); setDetail(null); }}>Đóng</button>
          </div>
          <YyTable
            columns={YY_VARIANTS[detail.code].columns}
            rows={detail.rows}
            caption={`Chi tiết YY${detail.code}`}
          />
          <p className="mt-3 text-sm text-slate-600">{detail.rows.length} bản ghi</p>
        </section>
      ) : null}
    </div>
  );
}
