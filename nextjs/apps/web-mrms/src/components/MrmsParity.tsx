'use client';

/**
 * dot-153 — component dùng chung cho trang parity MRMS: gọi BFF
 * /api/mrms/parity (allowlist MRMS.API bọc controller gốc MRMS Web).
 * Lưới có lọc + phân trang, form ghi có xác nhận, báo cáo thống kê
 * dữ liệu gốc thay iframe report server. Không dữ liệu giả: lỗi hiện rõ.
 */
import { useCallback, useEffect, useState } from 'react';
import { fieldLabel, formatCellValue, formatNumber, friendlyErrorMessage } from '@his-next/i18n';
import { visibleAutoColumnKeys } from '@/lib/mrms-auto-columns';
import { parityRowsOf, SINGLE_OBJECT_ENDPOINTS, visibleDetailEntries } from '@/lib/mrms-parity-shape';
import { PARITY_PREFILL_ID_EVENT, prefillContextFromRow, prefillIdForChannel, prefillIdFromRow } from '@/lib/mrms-prefill-id';
import { mrmsEnumLabel } from '@/lib/mrms-enum-format';
import { MRFEE_CODE2_WITHOUT_CODE1_MESSAGE, mrfeeCode2WithoutCode1, mrfeeLev3Demotion, mrfeeLev3DemotionMessage, mrfeeOldLev3Signal, type MrfeeOldLev3 } from '@/lib/mrfee-lev-guard';
import { numberFieldErrorKind, numberFieldErrorMessage } from '@/lib/number-field';

export interface Field { name: string; label: string; type?: string; placeholder?: string; required?: boolean; options?: { value: string; label: string }[]; defaultValue?: string; step?: string }
export interface Column { key: string; label: string }

/**
 * dot-453: nhãn cột kỹ thuật "Id"/"id"/"ID" (cột tự động/scaffold) hiển thị
 * tiếng Việt theo key; chỉ đổi nhãn, giữ nguyên key/payload.
 */
export function columnLabel(c: Column): string {
  if (!/^id$/i.test(c.label.trim())) return c.label;
  const label = fieldLabel(c.key);
  return label === 'Trường dữ liệu' ? 'Mã' : label;
}

async function callParity(endpoint: string, params: Record<string, unknown>) {
  const res = await fetch('/api/mrms/parity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint, params }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2108: error toàn khoảng trắng truthy qua || chặn fallback,
  // error object thành '[object Object]' (mẫu dot-2107 ParityPanel).
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `máy chủ trả HTTP ${res.status}`,
    );
  // dot-466: một số action Record gốc trả lỗi lồng trong data kèm envelope
  // SUCCESS ({state:'error', message} — PreView/HandleDCWriterServicePage).
  // Không được hiện thành thành công/lưới trống: ném message gốc thành lỗi.
  const d = json.data as { state?: unknown; message?: unknown } | null;
  if (d && typeof d === 'object' && !Array.isArray(d) && d.state === 'error') {
    throw new Error(typeof d.message === 'string' && d.message.trim() ? d.message : 'Thao tác thất bại');
  }
  return json.data;
}

// dot-1341: rowsOf theo contract từng endpoint (parityRowsOf): lưới
// array/{rows} giữ nguyên; GetFormJson/GetFormJsonFee (BasyVO object đơn)
// và LoadMedicalRecordHtml ({...record}) thành 1 dòng thay vì lưới rỗng.
/**
 * dot-2176 (partial-fix129, verify169): bỏ Math.max/fallback tổng
 * của dot-2108, fail-closed theo spec trực tiếp MRMS.API
 * ParityDtos.ParityPaging + Pagination.cs (BFF /api/mrms/parity chỉ
 * passthrough data sau stripSensitive, không đổi kiểu):
 * - PageResult {rows,total,page,records}: records là int tổng bản
 *   ghi (RepositoryBase ToPageList ref total), total là tổng SỐ
 *   TRANG — dot-2108 lấy total làm tổng dòng khi records hỏng là
 *   tổng giả; records chuỗi/lẻ/âm/Infinity/thiếu/nhỏ hơn số dòng
 *   trang hiện đều lệch spec -> lỗi tường minh, không nâng Math.max.
 * - Grid1 {rows,page:1,records:1,total:1} (GetZdGridList/
 *   GetOpGridList/GetPagintionZdList/GetPagintionSSList, gương gốc
 *   .NET Web records=1): records là placeholder, tổng thật là số
 *   dòng đã tải — rỗng thật 0 (dot-2108 hiện tổng giả 1), nhiều
 *   dòng hiện đúng n. Lệch chữ ký Grid1 -> lỗi.
 * - Mảng trần (getFeeTree/GetFeeOne/GetFeeSel/GetMedRecordTree/
 *   GetStaffListByDutyCode/GetDepartment/SysConfigList) và object
 *   đơn (SINGLE_OBJECT_ENDPOINTS, BasyVO không có records/total/
 *   rows; null = không tìm thấy): tổng = số dòng thật 0/1/n.
 * - Dòng không-object bị parityRowsOf lọc lặng làm raw dài hơn
 *   rows -> lỗi thay thiếu giả. Rỗng thật mọi dạng giữ nguyên.
 */
const GRID1_ENDPOINTS = new Set([
  '/api/MainRecord/GetZdGridList',
  '/api/MainRecord/GetOpGridList',
  '/api/PatientHistory/GetPagintionZdList',
  '/api/PatientHistory/GetPagintionSSList',
]);

export function parityTotalOf(data: unknown, rows: unknown[], endpoint: string): number {
  const badRows = () => new Error('máy chủ trả dòng dữ liệu không hợp lệ.');
  const badTotal = () => new Error('máy chủ trả tổng số dòng không hợp lệ.');
  if (SINGLE_OBJECT_ENDPOINTS.has(endpoint)) {
    if (data === null) return rows.length;
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw badRows();
    if ('rows' in data || 'records' in data || 'total' in data) throw badRows();
    return rows.length;
  }
  if (Array.isArray(data)) {
    if (GRID1_ENDPOINTS.has(endpoint)) throw badRows();
    if (data.length !== rows.length) throw badRows();
    return rows.length;
  }
  if (!data || typeof data !== 'object') throw badRows();
  const d = data as { rows?: unknown; records?: unknown; total?: unknown; page?: unknown };
  if (!Array.isArray(d.rows) || d.rows.length !== rows.length) throw badRows();
  if (GRID1_ENDPOINTS.has(endpoint)) {
    if (d.records !== 1 || d.total !== 1 || d.page !== 1) throw badTotal();
    return rows.length;
  }
  if (typeof d.records !== 'number' || !Number.isSafeInteger(d.records) || d.records < rows.length)
    throw badTotal();
  return d.records;
}
// dot-1532: enum MRMS (XB/sex/bazt/RecordStu) hiện nhãn gốc thay mã thô;
// rỗng/null hiện "—" thống nhất (trước null trống, chuỗi rỗng "—").
const cell = (v: unknown, key?: string) => {
  const label = mrmsEnumLabel(v, key);
  if (label === '') return '—';
  return label ?? formatCellValue(v, key);
};

const inputCls = 'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';

export function ParityGrid(props: {
  endpoint: string;
  columns?: Column[];
  filters?: Field[];
  initialParams?: Record<string, unknown>;
  note?: string;
  /**
   * dot-1437 opt-in: chọn dòng thì phát Id (theo prefillRowKeys, ưu
   * tiên trước thắng) cho ParityWriteForm cùng prefillIdChannel trên
   * trang điền sẵn field Id. Không gắn = giữ nguyên hành vi cũ.
   */
  prefillIdChannel?: string;
  prefillRowKeys?: string[];
  /**
   * dot-1509 opt-in: key dòng lưới gửi kèm detail prefill làm context
   * cho form cùng channel (lưới loại phí: id3/code2 để cảnh báo hạ
   * Lev3). Không gắn = detail chỉ có channel/id như dot-1437.
   */
  prefillContextKeys?: string[];
}) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries((props.filters ?? []).filter((f) => f.defaultValue !== undefined).map((f) => [f.name, f.defaultValue as string])));
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(async (p: number, vals: Record<string, string>) => {
    setLoading(true); setError('');
    try {
      const params: Record<string, unknown> = { ...(props.initialParams ?? {}), page: p, rows: 20 };
      for (const [k, v] of Object.entries(vals)) if (v !== '') params[k] = v;
      const data = await callParity(props.endpoint, params);
      const r = parityRowsOf(data, props.endpoint);
      setRows(r); setTotal(parityTotalOf(data, r, props.endpoint)); setPage(p);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      // dot-2176: lỗi (kể cả payload lệch spec) không giữ tổng cũ
      // cạnh lưới đã xóa — tổng giả sau khi tải lại thất bại.
      setRows([]); setTotal(0);
    } finally { setLoading(false); }
  }, [props.endpoint]);

  useEffect(() => { void load(1, Object.fromEntries((props.filters ?? []).filter((f) => f.defaultValue !== undefined).map((f) => [f.name, f.defaultValue as string]))); }, [load]);

  // dot-1295: cột tự động ẩn khóa Id kỹ thuật trần (dot-279 chỉ đẩy xuống
  // cuối nên lưới ≤8 cột vẫn hiện); khóa *Id có tên xuống cuối. Cột tường
  // minh giữ nguyên; Id vẫn xem đủ ở panel chi tiết khi chọn dòng.
  const autoKeys = rows[0] ? visibleAutoColumnKeys(Object.keys(rows[0])) : [];
  const cols: Column[] = (props.columns?.length
    ? props.columns
    : autoKeys.slice(0, 8).map((k) => ({ key: k, label: fieldLabel(k) })))
    .map((c) => ({ ...c, label: columnLabel(c) }));

  return (
    <section className="mt-4" data-testid="parity-grid">
      {props.note ? <p className="mb-2 text-sm text-slate-600">{props.note}</p> : null}
      {props.filters?.length ? (
        <form noValidate className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            // dot-289: lọc số âm/không hữu hạn chặn tiếng Việt, không gọi API.
            // dot-2097: phân loại int32/decimal theo step (hex/scientific/
            // lẻ/trần) qua numberFieldErrorKind, báo theo loại.
            const badNum = (props.filters ?? [])
              .map((f) => ({ f, kind: f.type === 'number' ? numberFieldErrorKind(f.step, values[f.name] ?? '') : null }))
              .find((x) => x.kind !== null);
            if (badNum?.kind) { setError(numberFieldErrorMessage(badNum.f.label, badNum.kind)); return; }
            void load(1, values);
          }}>
          {props.filters.map((f) => (
            <label key={f.name} className="text-sm text-slate-700">{f.label}
              {f.options ? (
                <select className={inputCls} value={values[f.name] ?? ''}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input className={inputCls} type={f.type ?? 'text'} placeholder={f.placeholder} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? (f.step ?? 'any') : undefined}
                  value={values[f.name] ?? ''}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
              )}
            </label>
          ))}
          <div className="flex items-end"><button className={btnCls} type="submit" disabled={loading}>
            {loading ? 'Đang tải…' : 'Truy vấn'}</button></div>
        </form>
      ) : null}
      {error ? <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
      <p className="mb-2 text-sm text-slate-600">Tổng số dòng: {total} · Trang {page}</p>
      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-100"><tr>
            {cols.map((c) => <th key={c.key} className="px-3 py-2 font-semibold">{c.label}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="cursor-pointer border-t border-slate-100 hover:bg-teal-50"
                onClick={() => {
                  setDetail(row);
                  // dot-1437: chỉ phát khi trang opt-in và dòng có Id dùng
                  // được; dòng không Id không xóa giá trị form đã gõ tay.
                  if (props.prefillIdChannel && props.prefillRowKeys?.length) {
                    const id = prefillIdFromRow(row, props.prefillRowKeys);
                    if (id) {
                      window.dispatchEvent(new CustomEvent(PARITY_PREFILL_ID_EVENT, {
                        detail: { channel: props.prefillIdChannel, id, context: prefillContextFromRow(row, props.prefillContextKeys) },
                      }));
                    }
                  }
                }}>
                {cols.map((c) => <td key={c.key} className="max-w-[240px] break-words px-3 py-2">{cell(row[c.key], c.key)}</td>)}
              </tr>
            ))}
            {!rows.length && !loading ? (
              <tr><td className="px-3 py-4 text-slate-500" colSpan={Math.max(cols.length, 1)}>
                Không có dữ liệu phù hợp (dữ liệu thật từ API gốc).</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {/* dot-2042: cột tự động cắt 8 cột đầu không còn im lặng (mẫu OR
          dot-2040) — cột còn lại vẫn xem đủ ở chi tiết dòng đã chọn. */}
      {!props.columns?.length && autoKeys.length > 8 ? (
        <p className="mt-1 text-xs text-slate-500">
          Hiển thị 8 cột đầu trên tổng {autoKeys.length} cột dữ liệu gốc — chọn dòng để xem đủ ở chi tiết.
        </p>
      ) : null}
      <div className="mt-2 flex gap-2">
        <button type="button" className={btnCls} disabled={page <= 1 || loading} onClick={() => void load(page - 1, values)}>Trang trước</button>
        <button type="button" className={btnCls} disabled={rows.length < 20 || loading} onClick={() => void load(page + 1, values)}>Trang sau</button>
      </div>
      {detail ? (
        <div className="mt-3 rounded-md border border-slate-200 bg-white p-3">
          <h2 className="mb-2 font-semibold">Chi tiết dòng đã chọn</h2>
          <dl className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {/* dot-1341: chi tiết lọc OrganizeId/JKKH/PATID/DH/địa chỉ/SFZH (case-insensitive, cả object lồng) */}
            {visibleDetailEntries(detail).map(([k, v]) => (
              <div key={k} className="break-words"><dt className="inline font-medium text-slate-600">{fieldLabel(k)}: </dt>
                <dd className="inline">{cell(v, k)}</dd></div>
            ))}
          </dl>
        </div>
      ) : null}
    </section>
  );
}

export function ParityWriteForm(props: {
  title: string;
  endpoint: string;
  fields: Field[];
  submitLabel: string;
  /** Kiểu bọc params (xử lý client-side, không truyền function từ server page). */
  wrapKind?: 'zd' | 'op' | 'patbasic' | 'dicdept' | 'mrfee' | 'lock';
  note?: string;
  /**
   * dot-1437 opt-in: nghe Id từ ParityGrid cùng channel và điền sẵn
   * đúng field prefillIdField (keyValue/recordId/dataId). Chỉ field đó
   * đổi; vẫn sửa tay được, không tự submit. Không gắn = không nghe.
   */
  prefillIdChannel?: string;
  prefillIdField?: string;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(props.fields.filter((f) => f.defaultValue !== undefined).map((f) => [f.name, f.defaultValue as string])));
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // dot-1509: tín hiệu bản ghi MrFee cũ cấp 3 từ dòng lưới đã chọn
  // (id3 + code2 cũ); chọn dòng khác/gửi thành công thì xóa, gõ tay
  // keyValue không tạo tín hiệu (không đoán cấp cũ).
  const [mrfeeOldLev3, setMrfeeOldLev3] = useState<MrfeeOldLev3 | null>(null);
  const wrapKind = props.wrapKind;
  const prefillChannel = props.prefillIdChannel;
  const prefillField = props.prefillIdField;
  const fieldNames = props.fields.map((f) => f.name).join(',');
  useEffect(() => {
    if (!prefillChannel || !prefillField) return;
    // Field khai sai tên thì không nghe — tránh điền vào khóa lạ không
    // hiển thị nhưng vẫn lọt vào params khi submit dạng {...values}.
    if (!fieldNames.split(',').includes(prefillField)) return;
    const onPrefill = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const id = prefillIdForChannel(detail, prefillChannel);
      if (id) {
        setValues((prev) => ({ ...prev, [prefillField]: id }));
        // dot-1509: mỗi lần chọn dòng cập nhật lại tín hiệu cấp 3 cũ
        // (dòng cấp 1/2 cho null, không giữ tín hiệu cũ của dòng trước).
        if (wrapKind === 'mrfee') setMrfeeOldLev3(mrfeeOldLev3Signal(detail, id));
      }
    };
    window.addEventListener(PARITY_PREFILL_ID_EVENT, onPrefill);
    return () => window.removeEventListener(PARITY_PREFILL_ID_EVENT, onPrefill);
  }, [prefillChannel, prefillField, fieldNames, wrapKind]);
  return (
    <section className="mt-4 rounded-md border border-slate-200 bg-white p-3" data-testid="parity-write">
      <h2 className="font-semibold">{props.title}</h2>
      {props.note ? <p className="mt-1 text-sm text-slate-600">{props.note}</p> : null}
      {props.prefillIdChannel && props.prefillIdField ? (
        <p className="mt-1 text-sm text-slate-600">Chọn một dòng ở lưới phía trên để điền sẵn {props.fields.find((f) => f.name === props.prefillIdField)?.label ?? 'mã bản ghi (Id)'}; vẫn sửa tay được và không tự gửi.</p>
      ) : null}
      <form noValidate className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const missing = props.fields.find((f) => f.required && !(values[f.name] ?? '').trim());
          if (missing) { setError(`Vui lòng nhập ${missing.label}`); return; }
          // dot-289: số âm/không hữu hạn chặn tiếng Việt (form noValidate).
          // dot-2097: phân loại int32/decimal theo step — NL decimal gốc
          // (BasyVO.NL) trước là ô text nên tuổi âm/hex/trần lọt xuống
          // bind decimal; nay chặn trước confirm, payload chuỗi giữ nguyên.
          const badNum = props.fields
            .map((f) => ({ f, kind: f.type === 'number' ? numberFieldErrorKind(f.step, values[f.name] ?? '') : null }))
            .find((x) => x.kind !== null);
          if (badNum?.kind) { setError(numberFieldErrorMessage(badNum.f.label, badNum.kind)); return; }
          // dot-1484: code1 trống + code2 có — gốc Form.cshtml cascade
          // code2 theo code1 nên tổ hợp này không tạo được; backend
          // MrFeeRepo chỉ xét code1 null là hạ Lev=1, bỏ qua code2 im
          // lặng. Chặn trước confirm, không đổi payload khi hợp lệ.
          if (props.wrapKind === 'mrfee' && mrfeeCode2WithoutCode1(values)) {
            setError(MRFEE_CODE2_WITHOUT_CODE1_MESSAGE); return;
          }
          // dot-1404: MrFeeRepo.SubmitForm khi sửa mà code1/code2 đều null
          // thì hạ Lev=1, ParentCode=null và tính lại Code (không merge-skip
          // như name/ShortCode) — sửa tên mà để trống nhóm cha là chuyển cấp
          // âm thầm. Cảnh báo riêng trong confirm, không chặn cứng (chuyển
          // lên cấp 1 có thể là chủ đích).
          const mrfeeLevReset = props.wrapKind === 'mrfee' && !!(values.keyValue ?? '').trim()
            && !(values.code1 ?? '').trim() && !(values.code2 ?? '').trim();
          // dot-1509: sửa bản ghi cấp 3 đã chọn từ lưới mà code1 có,
          // code2 trống — gốc Form.cshtml cho xóa code2 im lặng, backend
          // hạ Lev3 -> Lev2 + tính lại mã. Chỉ cảnh báo trong confirm
          // (hạ cấp có thể chủ đích), không chặn, payload không đổi.
          const mrfeeDemoteLev3 = props.wrapKind === 'mrfee' && mrfeeLev3Demotion(values, mrfeeOldLev3);
          const confirmMsg = mrfeeLevReset
            ? `${props.submitLabel}? Đang sửa loại phí mà Nhóm thu phí cấp 1/2 đều trống: loại phí sẽ chuyển thành nhóm cấp 1 và được tính lại mã. Thao tác ghi vào dữ liệu thật.`
            : mrfeeDemoteLev3 && mrfeeOldLev3
              ? `${props.submitLabel}? ${mrfeeLev3DemotionMessage(mrfeeOldLev3.oldCode2)} Thao tác ghi vào dữ liệu thật.`
              : `${props.submitLabel}? Thao tác ghi vào dữ liệu thật.`;
          if (!window.confirm(confirmMsg)) return;
          setBusy(true); setMsg(''); setError('');
          try {
            const v = values;
            const params: Record<string, unknown> =
              // dot-1325: zd ghim diagCode='DiagnosticSave' (hằng gốc MainEdit.cshtml) + dto.ZYH để dòng insert hiện lại ở lưới lọc ZYH; op thêm ZYH; patbasic thêm reldto:{} tránh NRE; mrfee gửi code1/code2/name/ShortCode đúng gốc MrFee/Form.cshtml (Code/ParentCode backend không đọc).
              props.wrapKind === 'zd' ? { zyh: v.zyh, diagCode: 'DiagnosticSave', dto: [{ BAH: v.bah, ZYH: v.zyh, JBMC: v.zdmc, JBDM: v.zddm }] }
              : props.wrapKind === 'op' ? { dto: [{ BAH: v.bah, ZYH: v.zyh, SSJCZMC: v.ssjczmc, SSJCZBM: v.ssjczbm, SSJCZRQ: v.ssjczrq, SZ: v.sz }] }
              : props.wrapKind === 'patbasic' ? { keyValue: v.keyValue, dto: { ...v, Id: v.keyValue, XM: v.XM, BAH: v.BAH, ZYH: v.zyhArchive }, reldto: {} }
              : props.wrapKind === 'dicdept' ? { keyValue: v.keyValue || null, entity: { Id: v.keyValue || null, ksbm: v.ksbm, ksmc: v.ksmc, zt: '1' } }
              : props.wrapKind === 'mrfee' ? { keyValue: v.keyValue || null, entity: { code1: v.code1 || null, code2: v.code2 || null, name: v.Name, ShortCode: v.ShortCode || null } }
              : props.wrapKind === 'lock' ? { blid: v.blid, bllx: v.bllx, isToLock: Number(v.isToLock) }
              : { ...values };
            const data = await callParity(props.endpoint, params);
            // dot-1509: gửi xong cấp bản ghi có thể đã đổi, tín hiệu
            // cấp 3 cũ hết chắc chắn — xóa để không cảnh báo sai lần sau.
            setMrfeeOldLev3(null);
            const d = data as { message?: string; data?: string } | null;
            setMsg(typeof d?.message === 'string' && d.message.trim() ? d.message.trim() : (typeof d?.data === 'string' && d.data.trim() ? d.data.trim() : 'Thao tác thành công.'));
          } catch (err) {
            setError(friendlyErrorMessage(err, 'Thao tác thất bại'));
          } finally { setBusy(false); }
        }}>
        {props.fields.map((f) => (
          <label key={f.name} className="text-sm text-slate-700">{f.label}{f.required ? ' *' : ''}
            {f.options ? (
              <select className={inputCls} required={f.required} value={values[f.name] ?? ''}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input className={inputCls} type={f.type ?? 'text'} placeholder={f.placeholder} required={f.required} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? (f.step ?? 'any') : undefined}
                value={values[f.name] ?? ''}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            )}
          </label>
        ))}
        <div className="flex items-end">
          <button className={btnCls} type="submit" disabled={busy}>{busy ? 'Đang lưu…' : props.submitLabel}</button>
        </div>
      </form>
      {msg ? <p className="mt-2 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900">{msg}</p> : null}
      {error ? <p role="alert" className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
    </section>
  );
}

interface ReportData {
  total?: number; totalAll?: number; archived?: number; deaths?: number;
  groups?: { name?: string; code?: string; count?: number; avgDays?: number }[];
  note?: string;
}

/**
 * dot-2215 (partial-fix167, verify207): fail-closed theo spec trực
 * tiếp ReportStatsController.Query (MRMS.API; BFF /api/mrms/parity
 * chỉ passthrough data sau stripSensitive, không đổi kiểu) — thay
 * lọc lặng/rỗng giả/0 giả của dot-2111:
 * - Luôn object {report,total,totalAll,archived,deaths,groups,note}:
 *   total=rows.Count, totalAll=all.Count (rows lọc từ all nên
 *   total<=totalAll), archived/deaths=rows.Count(...)<=total, đều
 *   int>=0; note chuỗi cố định không rỗng. Thiếu/lệch -> lỗi tường
 *   minh thay hiện 0/rỗng giả.
 * - groups luôn List GroupBy: mỗi group object, name là key đã
 *   fallback "(chưa ghi ...)" khi gốc rỗng nên chuỗi không rỗng,
 *   count=g.Count() int>=1. code chỉ disease (=MZZDDM, nullable:
 *   null/rỗng hợp lệ -> undefined), avgDays chỉ
 *   ward/inpatient/hospital (=Average double, lẻ hợp lệ, âm/không
 *   hữu hạn lệch spec ngày nằm viện). Group rác không lọc lặng.
 * - Invariant tổng theo nhánh: summary/homepage/default +
 *   ward/inpatient/hospital GroupBy toàn bộ rows, không Take ->
 *   sum(count)==total (rỗng thật total=0/groups=[] giữ nguyên);
 *   disease Take(100) trên rows -> <=100 group, sum<=total và
 *   <100 group thì sum==total; death GroupBy tập con rows ->
 *   sum<=total; operation/opregister GroupBy mr_basy_ss (không
 *   lọc kỳ) Take(100) -> chỉ <=100 group, không ràng buộc total.
 */
export function normalizeReportData(data: unknown): ReportData {
  const bad = () => new Error('Dữ liệu báo cáo trả về không đúng định dạng');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad();
  const d = data as Record<string, unknown>;
  if (typeof d.report !== 'string') throw bad();
  const report = d.report;
  const count = (v: unknown, min: number): number => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min) throw bad();
    return v;
  };
  const total = count(d.total, 0);
  const totalAll = count(d.totalAll, 0);
  const archived = count(d.archived, 0);
  const deaths = count(d.deaths, 0);
  if (total > totalAll || archived > total || deaths > total) throw bad();
  if (typeof d.note !== 'string' || !d.note.trim()) throw bad();
  if (!Array.isArray(d.groups)) throw bad();
  const needAvgDays = report === 'ward' || report === 'inpatient' || report === 'hospital';
  const groups = d.groups.map((g) => {
    if (!g || typeof g !== 'object' || Array.isArray(g)) throw bad();
    const row = g as Record<string, unknown>;
    if (typeof row.name !== 'string' || !row.name.trim()) throw bad();
    let code: string | undefined;
    if (row.code !== undefined && row.code !== null) {
      if (typeof row.code !== 'string') throw bad();
      code = row.code.trim() ? row.code.trim() : undefined;
    }
    let avgDays: number | undefined;
    if (row.avgDays !== undefined) {
      if (typeof row.avgDays !== 'number' || !Number.isFinite(row.avgDays) || row.avgDays < 0)
        throw bad();
      avgDays = row.avgDays;
    } else if (needAvgDays) throw bad();
    return { name: row.name.trim(), code, count: count(row.count, 1), avgDays };
  });
  const sum = groups.reduce((acc, g) => acc + (g.count ?? 0), 0);
  if (report === 'death') {
    if (sum > total) throw bad();
  } else if (report === 'disease') {
    if (groups.length > 100 || sum > total || (groups.length < 100 && sum !== total)) throw bad();
  } else if (report === 'operation' || report === 'opregister') {
    if (groups.length > 100) throw bad();
  } else if (sum !== total) throw bad();
  return { total, totalAll, archived, deaths, groups, note: d.note.trim() };
}
export function ParityReport(props: { report: string; groupLabel: string }) {
  const [ksrq, setKsrq] = useState('');
  const [jsrq, setJsqr] = useState('');
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const load = useCallback(async (a: string, b: string) => {
    setLoading(true); setError('');
    try {
      const params: Record<string, unknown> = { report: props.report };
      if (a) params.ksrq = a;
      if (b) params.jsrq = b;
      setData(normalizeReportData(await callParity('/api/ReportStats/Query', params)));
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được báo cáo'));
    } finally { setLoading(false); }
  }, [props.report]);
  useEffect(() => { void load('', ''); }, [load]);
  return (
    <section className="mt-4" data-testid="parity-report">
      <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Báo cáo thống kê từ dữ liệu gốc của MRMS, thay mẫu in gốc chưa cấu hình
        (ReportServer.HOST/tempCode). Đây không phải mẫu in của report máy chủ.
      </p>
      <form className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => { e.preventDefault(); void load(ksrq, jsrq); }}>
        <label className="text-sm text-slate-700">Từ ngày ra viện
          <input className={inputCls} type="date" value={ksrq} onChange={(e) => setKsrq(e.target.value)} /></label>
        <label className="text-sm text-slate-700">Đến ngày ra viện
          <input className={inputCls} type="date" value={jsrq} onChange={(e) => setJsqr(e.target.value)} /></label>
        <div className="flex items-end"><button className={btnCls} type="submit" disabled={loading}>
          {loading ? 'Đang tải…' : 'Thống kê'}</button></div>
      </form>
      {error ? <p role="alert" className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
      {data ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              ['Hồ sơ trong kỳ', data.total], ['Tổng hồ sơ', data.totalAll],
              ['Có số lưu trữ', data.archived], ['Tử vong ghi nhận', data.deaths],
            ].map(([label, v]) => (
              <div key={String(label)} className="rounded-md border border-slate-200 bg-white p-3">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="text-2xl font-bold text-teal-800">{v ?? 0}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100"><tr>
                <th className="px-3 py-2 font-semibold">{props.groupLabel}</th>
                <th className="px-3 py-2 font-semibold">Số lượng</th>
                <th className="px-3 py-2 font-semibold">Ngày nằm viện TB</th>
              </tr></thead>
              <tbody>
                {(data.groups ?? []).map((g, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="break-words px-3 py-2">{g.name ?? ''}{g.code ? ` (${g.code})` : ''}</td>
                    <td className="px-3 py-2">{g.count ?? 0}</td>
                    <td className="px-3 py-2">{typeof g.avgDays === 'number' ? formatNumber(Math.round(g.avgDays * 10) / 10) : ''}</td>
                  </tr>
                ))}
                {!(data.groups ?? []).length ? (
                  <tr><td className="px-3 py-4 text-slate-500" colSpan={3}>Không có dữ liệu trong kỳ.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {data.note ? <p className="mt-2 text-xs text-slate-500">{data.note}</p> : null}
        </>
      ) : null}
    </section>
  );
}
