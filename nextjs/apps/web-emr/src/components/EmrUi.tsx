'use client';

import {
  useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode,
} from 'react';
import { fieldLabel, friendlyErrorMessage } from '@his-next/i18n';
import { cellText } from '@/lib/emr-record';
import { scalarFormText } from '@/lib/identity-text';
import {
  applyEntityEdits, detailEntries, eligibleColumnCount, emrFieldLabel, emrFieldLabelOverride, entityFieldKindError, fieldText, isPlainDecimalText,
  pickColumns, scalarEntries, type EmrFieldKinds, type EmrUiRow,
} from '@/lib/emr-ui-helpers';

/** dot-1344: nhãn cục bộ EMR trước, map chung i18n sau. */
const labelOf = (key: string) => emrFieldLabel(key, fieldLabel);

/**
 * UI dùng chung EMR dot-145: fetch BFF /api/emr/*, 4 trạng thái
 * loading/rỗng/lỗi/có dữ liệu, bảng cuộn ngang trong khung (tràn ngang 0px
 * ở mobile), form entity dựng từ trường thật. Tiếng Việt, không nút giả:
 * mọi nút đều gọi BFF thật và hiện kết quả/lỗi thật.
 */

export type Row = EmrUiRow;
export interface BffResp {
  ok: boolean;
  error?: string;
  data?: unknown;
  count?: number;
}

export const inputCls =
  'min-w-0 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900';
export const btnCls =
  'min-h-[40px] rounded bg-teal-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50';
export const ghostCls =
  'min-h-[40px] rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 disabled:opacity-50';
export const dangerCls =
  'min-h-[40px] rounded border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 disabled:opacity-50';

const MALFORMED_LIST = 'Dữ liệu danh sách trả về không đúng định dạng';

const isRowObject = (v: unknown): v is Row =>
  !!v && typeof v === 'object' && !Array.isArray(v);

const isSafeCount = (v: unknown, min: number): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min;

/**
 * dot-2220: payload list lệch invariant BFF/.NET (mảng lẫn dòng
 * null/số/chuỗi/mảng/bool; paged {rows,total,page,records} thiếu/
 * sai kiểu — Paged() EMR.API luôn đủ 4 khóa int) là lỗi tường
 * minh, không lọc lặng thành thiếu dòng/rỗng giả/tổng giả như
 * objectRows dot-2112. Chỉ xét shape list: data mảng (mọi BFF
 * mảng qua useBff là List<entity|VO>: emr rows(), mau, mrqc-score,
 * sys-staff) hoặc object có rows kèm total/page/records (paged);
 * object đơn (main/pat/form/basy/fee/content…; settlement là mảng
 * IList từ dot-2268) giữ
 * nguyên, rỗng thật []/{rows:[],total:0,page:1,records:0} giữ.
 */
export function bffListError(res: BffResp | null): string | null {
  if (!res || res.ok !== true) return null;
  const d = res.data;
  if (Array.isArray(d)) return d.every(isRowObject) ? null : MALFORMED_LIST;
  if (isRowObject(d) && 'rows' in d && ('total' in d || 'page' in d || 'records' in d)) {
    return Array.isArray(d.rows) && d.rows.every(isRowObject) &&
      isSafeCount(d.total, 0) && isSafeCount(d.page, 1) && isSafeCount(d.records, 0)
      ? null
      : MALFORMED_LIST;
  }
  return null;
}

export function useBff(url: string | null) {
  const [res, setRes] = useState<BffResp | null>(null);
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0);
  const load = useCallback(async (u: string) => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const r = await fetch(u);
      const json = (await r.json()) as BffResp;
      // dot-2220: chặn tại biên fetch để State hiện lỗi tường minh
      // thay vì rowsOf ném vỡ render / lọc lặng thành rỗng giả.
      const listError = bffListError(json);
      if (seq === seqRef.current) {
        setRes(listError ? { ok: false, error: listError } : json);
      }
    } catch {
      if (seq === seqRef.current) setRes({ ok: false, error: 'Không gọi được máy chủ' });
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (url) void load(url);
    else setRes(null);
  }, [url, load]);
  const reload = useCallback(() => {
    if (url) void load(url);
  }, [url, load]);
  return { res, loading, reload };
}

export async function bffPost(url: string, body: Record<string, unknown>): Promise<BffResp> {
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return (await r.json()) as BffResp;
  } catch {
    return { ok: false, error: 'Không gọi được máy chủ' };
  }
}

/** Trạng thái gửi form ghi: thông báo thành công/lỗi thật từ BFF. */
export function useSubmit(onDone?: () => void) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = useCallback(
    async (url: string, body: Record<string, unknown>, okText: string) => {
      setBusy(true);
      setMsg(null);
      const res = await bffPost(url, body);
      setBusy(false);
      if (res.ok === true) {
        setMsg({ ok: true, text: okText });
        onDone?.();
      } else {
        setMsg({ ok: false, text: `Lỗi: ${typeof res.error === 'string' && res.error.trim() ? res.error.trim() : 'không rõ'}` });
      }
      return res;
    },
    [onDone],
  );
  return { busy, msg, setMsg, submit };
}

export function Notice({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <p
      role={msg.ok ? 'status' : 'alert'}
      className={`mt-3 rounded p-3 text-sm ${msg.ok ? 'bg-teal-50 text-teal-800' : 'bg-red-50 text-red-700'}`}
    >
      {msg.text}
    </p>
  );
}

export function rowsOf(res: BffResp | null): Row[] {
  // Chưa tải (null) / BFF báo lỗi: State hiện loading/lỗi, không
  // phải rỗng giả. ok:true mà data không phải mảng dòng object
  // hoặc paged {rows,...} hợp lệ là lệch spec BFF nuôi chỗ gọi
  // (rows()/paged() EMR.API, mau/mrqc-score/sys-staff mảng) —
  // ném lỗi tường minh (floating selector bắt thành thông báo;
  // đường useBff đã chặn trước ở bffListError) thay lọc lặng
  // objectRows dot-2112 thành thiếu dòng/rỗng giả.
  if (!res || res.ok !== true) return [];
  const d = res.data;
  if (Array.isArray(d) && d.every(isRowObject)) return d;
  if (isRowObject(d) && Array.isArray(d.rows) && d.rows.every(isRowObject) &&
    isSafeCount(d.total, 0) && isSafeCount(d.page, 1) && isSafeCount(d.records, 0)) {
    return d.rows as Row[];
  }
  throw new Error(MALFORMED_LIST);
}

export function totalOf(res: BffResp | null): number | undefined {
  if (!res || res.ok !== true) return undefined;
  const d = res.data;
  // Mảng thuần không có mẫu số phân trang — undefined như cũ.
  // dot-2228: mẫu số hiển thị "rows.length / X dòng" phải là
  // records (Pagination.records = tổng số bản ghi), KHÔNG phải
  // total (Pagination.total = tổng số TRANG, getter
  // ceil(records/rows) — Pagination.cs; Paged() EMR.API xuất cả
  // hai). Trước đây trả d.total nên 15 dòng/trang, 41 bản ghi
  // hiện "15 / 3" thay vì "15 / 41". total/records lệch int an
  // toàn >=0 là lỗi tường minh; records=0 cạnh dòng thật giữ
  // (service không qua QueryWithPage chưa gán records — dot-2220,
  // chỗ gọi ẩn mẫu số 0), nhưng 0<records<rows.length trái spec
  // records=tổng bản ghi chứa trang này -> fail-closed.
  if (Array.isArray(d)) return undefined;
  if (isRowObject(d) && 'rows' in d) {
    if (!isSafeCount(d.total, 0) || !isSafeCount(d.records, 0)) {
      throw new Error(MALFORMED_LIST);
    }
    if (Array.isArray(d.rows) && d.records > 0 && d.records < d.rows.length) {
      throw new Error(MALFORMED_LIST);
    }
    return d.records;
  }
  return undefined;
}

export function State({
  loading, res, emptyText, hasData,
}: {
  loading: boolean;
  res: BffResp | null;
  emptyText: string;
  hasData: boolean;
}) {
  if (loading) return <p className="mt-4 text-sm text-slate-600">Đang tải dữ liệu thật…</p>;
  if (res && res.ok !== true) {
    return <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">Lỗi: {typeof res.error === 'string' && res.error.trim() ? res.error.trim() : 'không rõ'}</p>;
  }
  if (res?.ok === true && !hasData) {
    return <p className="mt-4 rounded bg-amber-50 p-3 text-sm text-amber-800">{emptyText}</p>;
  }
  return null;
}

/** Bảng dữ liệu thật: cột chọn từ trường thật, cuộn ngang trong khung. */
export function DataTable({
  rows, preferred = [], maxCols = 8, actions, onRowClick, fieldLabels,
}: {
  rows: Row[];
  preferred?: string[];
  maxCols?: number;
  /** Nhãn theo ngữ cảnh lưới (dot-1475): khóa trùng tên khác nghĩa, vd ysmc Blys. */
  fieldLabels?: Record<string, string>;
  actions?: (row: Row) => ReactNode;
  onRowClick?: (row: Row) => void;
}) {
  if (rows.length === 0) return null;
  const cols = pickColumns(rows, preferred, maxCols);
  // dot-2042: cắt cột ở maxCols không còn im lặng — ghi rõ tổng số cột.
  const totalCols = eligibleColumnCount(rows);
  return (
    <>
    <div className="mt-4 max-w-full overflow-x-auto rounded border border-slate-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {cols.map((c) => (
              <th key={c} className="whitespace-nowrap px-3 py-2 font-medium">{emrFieldLabelOverride(c, fieldLabels, fieldLabel)}</th>
            ))}
            {actions ? <th className="whitespace-nowrap px-3 py-2 font-medium">Thao tác</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className={`border-t border-slate-100 ${onRowClick ? 'cursor-pointer hover:bg-teal-50' : ''}`}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
            >
              {cols.map((c) => (
                <td key={c} className="max-w-[16rem] truncate whitespace-nowrap px-3 py-2" title={cellText(r[c], c)}>
                  {cellText(r[c], c)}
                </td>
              ))}
              {actions ? (
                <td className="whitespace-nowrap px-3 py-2" onClick={(e) => e.stopPropagation()}>
                  <span className="flex flex-wrap gap-1">{actions(r)}</span>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {totalCols > cols.length ? (
      <p className="mt-1 text-xs text-slate-500">
        Hiển thị {cols.length} cột đầu trên tổng {totalCols} cột dữ liệu gốc.
      </p>
    ) : null}
    </>
  );
}

/**
 * Danh sách cặp trường/giá trị của 1 object thật (trang bìa, form, meta…).
 * dot-1356: detailEntries strip trường nhạy cảm/kỹ thuật (denylist dot-1344)
 * khỏi hiển thị; EntityForm bên dưới giữ nguyên trường sửa (ranh giới rõ).
 */
export function DetailList({ data, title }: { data: Row | null; title?: string }) {
  if (!data) return null;
  const entries = detailEntries(data);
  if (entries.length === 0) return null;
  return (
    <section className="mt-4">
      {title ? <h2 className="text-base font-semibold text-slate-900">{title}</h2> : null}
      <dl className="mt-2 grid grid-cols-1 gap-2 rounded border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
        {entries.map(([k, v]) => (
          <div key={k} className="flex min-w-0 justify-between gap-4 border-b border-slate-100 pb-1">
            <dt className="shrink-0 text-slate-500">{labelOf(k)}</dt>
            <dd className="min-w-0 break-words text-right font-medium">{cellText(v, k)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Field({
  label, value, onChange, type = 'text', placeholder, required, options, onClick, onKeyDown,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  /** dot-1498: floating selector gốc kích hoạt khi click input. */
  onClick?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
      {label}{required ? ' *' : ''}
      {type === 'textarea' ? (
        <textarea required={required} rows={3} className={inputCls} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : type === 'checkbox' ? (
        // dot-1446: preload nhận cả 'true' (dạng gốc khi ghi) lẫn '1'
        // (dạng cũ trong DB) như formSerialize gốc; toggle gửi
        // 'true'/'false' đúng gốc, không phải '1'/'0'.
        <input type="checkbox" className="h-5 w-5" checked={value === 'true' || value === '1'} onChange={(e) => onChange(e.target.checked ? 'true' : 'false')} />
      ) : options ? (
        <select required={required} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input
          type={type}
          required={required}
          className={inputCls}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onClick={onClick}
          onKeyDown={onKeyDown}
        />
      )}
    </label>
  );
}

/**
 * dot-1498 floating selector gốc (newtouchFloatingSelector): click/gõ vào
 * trường mới tải theo keyword = giá trị hiện tại (không tự tải lúc mount),
 * chọn dòng gán nhiều trường qua `apply`. Chỉ form khai prop này mới có;
 * form khác giữ nguyên hành vi.
 */
export interface FloatingSelectorConfig {
  field: string;
  caption: string;
  columns: { key: string; label: string }[];
  /** edits hiện tại cho selector phụ thuộc trường khác (dot-1555 AreValuemc theo ysmxId). */
  load: (keyword: string, edits: Record<string, string>) => Promise<Row[]>;
  apply: (row: Row) => Record<string, string>;
}

/**
 * Form sửa/thêm entity: trường vô hướng thật của dòng đang sửa, hoặc danh
 * sách trường `fields` khi thêm mới. Gửi entity đã gộp (giữ trường lồng).
 */
export function EntityForm({
  title, initial, fields, requiredFields, ensureFields, fieldOptions, fieldTypes, fieldKinds, fieldLabels, floatingSelector, floatingSelectors, submitLabel, busy, onSubmit, onCancel,
}: {
  title: string;
  initial: Row;
  fields?: string[];
  /** Trường bắt buộc gốc (dot-223): luôn hiện (kể cả lưới rỗng) + chặn trống. */
  requiredFields?: string[];
  /** Trường luôn hiện nhưng không bắt buộc (điều kiện/sub-form). */
  ensureFields?: string[];
  /** Options select cố định theo tên trường gốc (dot-225), vd mlqx 1/2/0. */
  fieldOptions?: Record<string, { value: string; label: string }[]>;
  /** Type textarea/checkbox theo tên trường gốc (dot-234). */
  fieldTypes?: Record<string, string>;
  /**
   * Kiểu DTO đích theo trường (dot-1461): int/decimal validate + convert
   * số, string giữ mã nguyên văn ('001'). Khai theo đúng DTO của form —
   * tên trường trùng nhau giữa các DTO có kiểu khác nhau (Px/Id/Zt/qx/NL)
   * nên không có map toàn cục; không khai thì hành vi cũ.
   */
  fieldKinds?: EmrFieldKinds;
  /** Nhãn theo ngữ cảnh form (dot-1475): khóa trùng tên khác nghĩa, vd xy/nl Hljl. */
  fieldLabels?: Record<string, string>;
  /** Floating selector cho 1 trường (dot-1498, vd Table_Name của BlmlAdd). */
  floatingSelector?: FloatingSelectorConfig;
  /** Floating selector bổ sung (dot-1555, vd AreValuemc cạnh Element_Name). */
  floatingSelectors?: FloatingSelectorConfig[];
  submitLabel: string;
  busy: boolean;
  onSubmit: (entity: Row) => void;
  onCancel: () => void;
}) {
  const baseKeys = fields ?? scalarEntries(initial).map(([k]) => k);
  const formLabelOf = (key: string) => emrFieldLabelOverride(key, fieldLabels, fieldLabel);
  const canon = (k: string) => baseKeys.find((x) => x.toLowerCase() === k.toLowerCase()) ?? k;
  const requiredKeys = (requiredFields ?? []).map(canon);
  const keys = [...baseKeys, ...[...requiredKeys, ...(ensureFields ?? []).map(canon)].filter((k) => !baseKeys.includes(k))];
  const [error, setError] = useState('');
  const [edits, setEdits] = useState<Record<string, string>>(() =>
    // dot-2063: trường khai tường minh mà giá trị object/mảng/
    // Infinity thành '' thay '[object Object]' trong ô sửa rồi
    // Lưu ghi đè; bool/chuỗi nguyên văn/số hữu hạn giữ như cũ.
    Object.fromEntries(keys.map((k) => [k, scalarFormText(initial[k])])),
  );
  // dot-1498: panel selector chỉ mở/tải khi người dùng click/gõ vào
  // trường (clickautotrigger + keyup gốc), không tự tải lúc mount; seq
  // chặn kết quả keyword cũ ghi đè keyword mới. dot-1555: state/seq
  // theo từng trường để form chi tiết cấu trúc có 2 selector độc lập
  // (Element_Name + AreValuemc phụ thuộc ysmxId trong edits).
  const selectors = [
    ...(floatingSelector ? [floatingSelector] : []),
    ...(floatingSelectors ?? []),
  ];
  type SelectorState = { open: boolean; rows: Row[]; loading: boolean; error: string };
  const [selectorStates, setSelectorStates] = useState<Record<string, SelectorState>>({});
  const selectorSeqRef = useRef<Record<string, number>>({});
  const patchSelectorState = (key: string, patch: Partial<SelectorState>) =>
    setSelectorStates((s) => ({
      ...s,
      // dot-1992: mặc định chỉ khi chưa có state cho trường này; viết
      // {...defaults, ...s[key]} bị TS2783 vì s[key] khai đủ 4 khóa.
      [key]: {
        ...(s[key] ?? { open: false, rows: [], loading: false, error: '' }),
        ...patch,
      },
    }));
  const loadSelector = async (
    cfg: FloatingSelectorConfig, keyword: string, editsSnapshot: Record<string, string>,
  ) => {
    const key = cfg.field.toLowerCase();
    const seq = (selectorSeqRef.current[key] ?? 0) + 1;
    selectorSeqRef.current[key] = seq;
    patchSelectorState(key, { open: true, loading: true, error: '' });
    try {
      const rows = await cfg.load(keyword, editsSnapshot);
      if (seq === selectorSeqRef.current[key]) patchSelectorState(key, { rows });
    } catch (e) {
      if (seq === selectorSeqRef.current[key]) {
        patchSelectorState(key, {
          rows: [],
          error: friendlyErrorMessage(e, 'Không tải được danh sách chọn'),
        });
      }
    } finally {
      if (seq === selectorSeqRef.current[key]) patchSelectorState(key, { loading: false });
    }
  };
  const applySelector = (floatingSelector: FloatingSelectorConfig, row: Row) => {
    const patch = floatingSelector.apply(row);
    // Gán đúng khóa đang hiện trong form (khác hoa/thường vẫn khớp);
    // khóa ẩn không hiện (vd Bllx khi fields mẫu thiếu) vẫn vào edits
    // để payload giữ nguyên như form gốc gửi trường ẩn.
    setEdits((s) => {
      const next = { ...s };
      for (const [k, v] of Object.entries(patch)) next[canon(k)] = v;
      return next;
    });
    patchSelectorState(floatingSelector.field.toLowerCase(), { open: false });
  };
  return (
    <form
      noValidate
      className="mt-4 rounded border border-teal-200 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        // dot-1987: nhãn trường của biểu mẫu này (kèm ghi đè fieldLabels)
        // dùng chung tên fieldLabel như khóa dot-289/409. Đây là alias của
        // formLabelOf (nhãn cục bộ EMR), KHÔNG phải fieldLabel map chung
        // import ở đầu file — dot-1344 khóa đúng binding này (dot-1992).
        const fieldLabel = formLabelOf;
        const missing = requiredKeys.find((k) => !(edits[k] ?? '').trim());
        if (missing) { setError(`Vui lòng nhập ${fieldLabel(missing)}`); return; }
        // dot-1461: '2.5' vào trường int của DTO đích (kể cả trường mới
        // gốc null) chặn tiếng Việt tại form thay vì lỗi deserialize
        // backend; decimal nhận '2.5', mã string giữ '001'.
        const badKind = entityFieldKindError(edits, fieldKinds);
        if (badKind) {
          setError(badKind.kind === 'int'
            ? `Trường ${formLabelOf(badKind.key)} phải là số nguyên`
            : `Trường ${formLabelOf(badKind.key)} phải là số hợp lệ`);
          return;
        }
        // dot-409: trường gốc là số mà nhập chữ/1e999 thì applyEntityEdits gửi
        // nguyên chuỗi hoặc Infinity (JSON thành null) tới POST ghi. Chặn tiếng
        // Việt trước onSubmit; âm giữ nguyên, rỗng (xóa trắng số gốc) thì
        // applyEntityEdits bỏ field theo dot-1446.
        // dot-2095: hex/scientific ('0x10'/'1e2') finite nhưng là
        // giá trị giả qua Number() trần — chỉ thập phân thường.
        const badNum = keys.find(
          (k) => typeof initial[k] === 'number' && (edits[k] ?? '').trim() !== '' && !isPlainDecimalText(edits[k] ?? ''),
        );
        if (badNum) { setError(`Trường ${fieldLabel(badNum)} phải là số hợp lệ`); return; }
        setError('');
        onSubmit(applyEntityEdits(initial, edits, fieldKinds));
      }}
    >
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {keys.map((k) => {
          const floatingSelector = selectors.find(
            (s) => s.field.toLowerCase() === k.toLowerCase(),
          );
          const selectorState = floatingSelector
            ? selectorStates[floatingSelector.field.toLowerCase()]
            : undefined;
          const closeSelector = () => {
            if (floatingSelector) {
              patchSelectorState(floatingSelector.field.toLowerCase(), { open: false });
            }
          };
          const field = (
            <Field
              label={formLabelOf(k)}
              required={requiredKeys.includes(k)}
              options={fieldOptions?.[k] ?? fieldOptions?.[k.toLowerCase()]}
              type={fieldTypes?.[k] ?? fieldTypes?.[k.toLowerCase()]}
              value={edits[k] ?? ''}
              onChange={(v) => {
                setEdits((s) => ({ ...s, [k]: v }));
                if (floatingSelector) {
                  void loadSelector(floatingSelector, v, { ...edits, [k]: v });
                }
              }}
              onClick={floatingSelector
                ? () => void loadSelector(floatingSelector, edits[k] ?? '', edits)
                : undefined}
              onKeyDown={floatingSelector
                ? (e) => { if (e.key === 'Escape') closeSelector(); }
                : undefined}
            />
          );
          if (!floatingSelector) {
            return <div key={k} className="min-w-0">{field}</div>;
          }
          return (
            <div key={k} className="relative min-w-0">
              {field}
              {selectorState?.open ? (
                <div
                  role="listbox"
                  aria-label={floatingSelector.caption}
                  className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded border border-slate-300 bg-white shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
                    <span className="text-sm font-medium text-slate-800">{floatingSelector.caption}</span>
                    <button type="button" className={ghostCls} onClick={closeSelector}>
                      Đóng
                    </button>
                  </div>
                  {selectorState.loading ? (
                    <p className="px-3 py-2 text-sm text-slate-600">Đang tải danh sách…</p>
                  ) : selectorState.error ? (
                    <p role="alert" className="px-3 py-2 text-sm text-red-700">Lỗi: {selectorState.error}</p>
                  ) : selectorState.rows.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-slate-600">Không có dòng nào khớp từ khóa.</p>
                  ) : (
                    <>
                      <div
                        className="grid gap-2 border-b border-slate-100 px-3 py-1 text-xs font-medium text-slate-500"
                        style={{ gridTemplateColumns: `repeat(${floatingSelector.columns.length}, minmax(0, 1fr))` }}
                      >
                        {floatingSelector.columns.map((c) => <span key={c.key}>{c.label}</span>)}
                      </div>
                      {selectorState.rows.map((row, i) => (
                        <button
                          key={i}
                          type="button"
                          role="option"
                          aria-selected={false}
                          className="grid w-full gap-2 px-3 py-2 text-left text-sm text-slate-900 hover:bg-teal-50"
                          style={{ gridTemplateColumns: `repeat(${floatingSelector.columns.length}, minmax(0, 1fr))` }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applySelector(floatingSelector, row)}
                        >
                          {floatingSelector.columns.map((c) => (
                            <span key={c.key} className="min-w-0 break-words">{fieldText(row, [c.key])}</span>
                          ))}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {error ? <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className={btnCls} disabled={busy}>{submitLabel}</button>
        <button type="button" className={ghostCls} onClick={onCancel}>Hủy</button>
      </div>
    </form>
  );
}

/** Xác nhận xóa 2 bước (không xóa ngay 1 chạm trên dữ liệu lâm sàng). */
export function ConfirmDelete({
  label, busy, onConfirm,
}: {
  label: string;
  busy: boolean;
  onConfirm: () => void;
}) {
  const [arming, setArming] = useState(false);
  if (!arming) {
    return (
      <button type="button" className={dangerCls} onClick={() => setArming(true)}>{label}</button>
    );
  }
  return (
    <>
      <button type="button" className={dangerCls} disabled={busy} onClick={onConfirm}>
        Xác nhận {label.toLowerCase()}
      </button>
      <button type="button" className={ghostCls} onClick={() => setArming(false)}>Không</button>
    </>
  );
}

export function LimitNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {children}
    </p>
  );
}
