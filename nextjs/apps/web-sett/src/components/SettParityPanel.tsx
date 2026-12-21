'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { settCatalogColumns, type SettCatalogKind } from '@/lib/sett-catalog-columns';
import { formatCountValue } from '@/lib/booking-esb';
import { hasNonexistentIsoDate, settNumberFieldErrorKind } from '@/lib/money';
import { bffCount, bffErrorText, bffKeyText, bffMsgText, bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import {
  filterCommercialInsurance,
  selectorPickedLabel,
  selectorPickValue,
  type SelectorRow,
} from '@/lib/sett-selector';

/**
 * dot-154: panel dùng chung cho các trang Sett parity — gọi BFF
 * /api/sett/parity (allowlist 27 action, session bắt buộc), hiển thị dữ liệu
 * thật Sett.API trả về đúng tên cột gốc. Không mock, không nút giả: mọi nút
 * đều gọi action thật; ghi có xác nhận trước khi gửi.
 */
export interface ParityField {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox';
  options?: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  /** dot-2096: '1' = int32 gốc, 'any' = decimal tiền/tỷ lệ (guard settNumberFieldErrorKind); mặc định 'any'. */
  step?: string;
  /** dot-1438: field readonly tự bằng field nguồn (sycs = zcs ở form hồ sơ
   * bảo hiểm gốc: newtouch_Readonly + $('#sycs').val($('#zcs').val())).
   * Chỉ áp cho input text/number; payload vẫn gửi field này như cũ. */
  derivedFrom?: string;
}
export interface ParityColumn {
  key: string;
  label: string;
}
/**
 * dot-1505: selector tra cứu ngoài form submit — chọn dòng thật từ
 * action parity đã allowlist rồi ghi khóa vào field đích có sẵn
 * (targetField, vd patId/bxCode); keyword/kết quả selector không vào
 * payload submit. valueKey là khóa của dòng kết quả (vd patid thường
 * của xt_brjbxx, bxCode của xt_sybx), displayColumns/pickedKeys chỉ
 * để nhận diện (blh/xm, Name) như gốc .NET.
 * dot-1754: field đích của selector là readonly như gốc (patId readonly,
 * bxCode ẩn tự điền) — chỉ chọn dòng thật mới ghi khóa, không gõ tay mã
 * không tồn tại/tên công ty vào khóa tạo hồ sơ mồ côi. Field cùng tên
 * nhưng không có selector trong section (vd bxCode tạo công ty) vẫn nhập
 * tay như cũ.
 */
export interface ParitySelector {
  targetField: string;
  label: string;
  action: string;
  valueKey: string;
  displayColumns: ParityColumn[];
  pickedKeys: string[];
  hint?: string;
  /** Tải toàn bộ danh mục (keyword rỗng) rồi lọc phía client. */
  loadAll?: boolean;
  clientFilter?: 'commercialInsurance';
  /** Bắt buộc nhập từ khóa trước khi tra (tránh đổ toàn bộ bệnh nhân). */
  requireKeyword?: boolean;
}
export interface ParitySection {
  title: string;
  action: string;
  fields?: ParityField[];
  columns: ParityColumn[];
  submitLabel?: string;
  autoLoad?: boolean;
  /** dot-1398: section catalog nhập tay — cột theo loại danh mục đã gửi
   * (sett-catalog-columns.ts) thay cột tĩnh chỉ khớp mặc định. */
  catalogColumns?: SettCatalogKind;
  selectors?: ParitySelector[];
  confirm?: string;
  rowAction?: { label: string; action: string; paramKey: string; rowKey: string; confirm: string; hideWhen?: { key: string; values: string[] } };
}

type Row = Record<string, unknown>;

function toRows(data: unknown): { rows: Row[]; records: number | null } {
  // dot-1611: entry null/số/chuỗi/mảng bỏ (không crash row[key]/đếm giả);
  // records Infinity/âm/lẻ -> số dòng thật. Object đơn giữ records 1.
  if (Array.isArray(data)) {
    const rows = bffObjectRows<Row>(data);
    return { rows, records: rows.length };
  }
  const obj = bffObject(data);
  if (obj) {
    if (Array.isArray(obj.rows)) {
      const rows = bffObjectRows<Row>(obj.rows);
      return { rows, records: bffCount(obj.records, rows.length) };
    }
    return { rows: [obj], records: 1 };
  }
  return { rows: [], records: 0 };
}

function cell(v: unknown, key?: string): string {
  // dot-1523: cột số lượng lịch khám (TotalNum/YYNum ở /dang-ky-ngoai-tru,
  // /dat-lich-kham) rỗng/null -> '—' nhất quán DoctorSchedule, không ô trống.
  // dot-1531 (residual dot-1526): sl/tongSl/refundNum cũng là số lượng chắc
  // chắn theo gốc ParityService — sl select thẳng mz_jsmx/zy_xmjfb/zy_ypjfb
  // (decimal/int, dòng đảo âm), tongSl = sum(sl) (có thể null khi mọi sl
  // null, hoặc 0 thật qua isnull(sum(sl),0)), refundNum int > 0 của
  // HospitalRefund_btnTuiFei. Trước đây qua formatCellValue: null -> ô
  // trống, chữ/object/bool/Infinity hiện thô/JSON/Có/∞. Nay qua
  // formatCountValue: 0 thật (kể cả sl âm/thập phân) giữ nguyên, rỗng/
  // chữ/object/bool/NaN/Infinity -> '—'. Chỉ hiển thị, payload/CSV không đổi.
  const k = (key ?? '').toLowerCase();
  if (k === 'totalnum' || k === 'yynum') return formatCountValue(v);
  if (k === 'sl' || k === 'tongsl' || k === 'refundnum') return formatCountValue(v);
  if (v === null || v === undefined) return '';
  // dot-1575: cột parity còn lại qua formatCellValue (package dùng chung)
  // hiện object/array thành JSON thô, toàn khoảng trắng thành ô trống,
  // Infinity thành "∞". Chặn tại web-sett -> '—'; chuỗi/số hữu hạn/bool
  // thật giữ nguyên formatCellValue (ngày/mã/trạng thái), null giữ '' cũ.
  if (typeof v === 'object') return '—';
  if (typeof v === 'string' && v.trim() === '') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  return formatCellValue(v, key);
}

async function callParity(action: string, params: Record<string, unknown>) {
  const res = await fetch('/api/sett/parity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });
  const raw = bffObject(await res.json().catch(() => null));
  const json = (raw ?? {}) as {
    ok?: unknown; // dot-1796: runtime la khong con type noi doi boolean
    data?: unknown;
    msg?: unknown;
    sub_msg?: unknown;
    error?: unknown;
  };
  // dot-469: HTTP lỗi không bao giờ là thành công kể cả khi body ok=true;
  // error rỗng/toàn khoảng trắng thì fallback kèm status.
  // dot-1611: envelope null/mảng, error/msg/sub_msg object/số không crash
  // `.trim()` — nhất là sau ghi thành công (báo lỗi giả -> gửi lại).
  if (!res.ok || json.ok !== true) {
    throw new Error(bffErrorText(json.error, `Không tải được dữ liệu (HTTP ${res.status})`));
  }
  // sub_msg khác msg (chi tiết bổ sung) thì giữ cả hai, không nuốt.
  const merged = bffMsgText(json.msg, json.sub_msg);
  return { ...json, msg: merged ?? undefined };
}

function SelectorBlock({
  selector,
  currentValue,
  onPick,
}: {
  selector: ParitySelector;
  currentValue: string;
  onPick: (targetField: string, value: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<SelectorRow[] | null>(null);
  const [picked, setPicked] = useState<{ value: string; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0); // dot-1675: Enter trong ô keyword bỏ qua nút disabled, tra cũ chậm ghi đè tra mới -> chọn nhầm patId/bxCode

  async function onSearch() {
    const seq = ++seqRef.current;
    const kw = keyword.trim();
    if (selector.requireKeyword && kw === '') {
      // dot-1683 (steer verify dot-1675): seq đã tăng nên tra cũ bị guard
      // cả finally — nhánh này là bản mới nhất, phải tự tắt loading kẻo
      // nút Tra cứu kẹt disabled. Không dời seq xuống sau validate.
      setLoading(false);
      setError('Vui lòng nhập từ khóa tra cứu');
      setRows(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const json = await callParity(selector.action, {
        keyword: selector.loadAll ? '' : kw,
      });
      let found = toRows(json.data).rows as SelectorRow[];
      if (selector.clientFilter === 'commercialInsurance') {
        found = filterCommercialInsurance(found, kw);
      }
      if (seq !== seqRef.current) return;
      setRows(found);
    } catch (e) {
      if (seq !== seqRef.current) return;
      setError(friendlyErrorMessage(e, 'Lỗi không xác định'));
      setRows(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  function pick(row: SelectorRow) {
    const value = selectorPickValue(row, selector.valueKey);
    if (value === null) {
      setError('Dòng đã chọn thiếu khóa, không ghi vào biểu mẫu');
      return;
    }
    onPick(selector.targetField, value);
    setPicked({ value, label: selectorPickedLabel(row, selector.pickedKeys) });
    setRows(null);
    setError(null);
  }

  return (
    <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
        {selector.label}
        <span className="flex flex-wrap gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void onSearch();
              }
            }}
            className="min-h-[44px] min-w-[220px] flex-1 rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void onSearch()}
            className="min-h-[44px] rounded-md border border-teal-700 px-4 font-medium text-teal-800 disabled:opacity-60"
          >
            {loading ? 'Đang tra…' : 'Tra cứu'}
          </button>
        </span>
      </label>
      {selector.hint ? <p className="mt-1 text-sm text-slate-600">{selector.hint}</p> : null}
      {picked && picked.value === currentValue ? (
        <p className="mt-2 text-sm text-teal-800">
          Đã chọn: {picked.label || picked.value} (khóa {selector.targetField}: {picked.value})
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 rounded-md bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {rows !== null ? (
        rows.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">Không có dòng khớp (kết quả thật từ Sett.API).</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr>
                  {selector.displayColumns.map((c) => (
                    <th key={c.key} className="border-b border-slate-200 px-2 py-2 text-left font-semibold text-slate-800">
                      {c.label}
                    </th>
                  ))}
                  <th className="border-b border-slate-200 px-2 py-2 text-left">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="odd:bg-white">
                    {selector.displayColumns.map((c) => (
                      <td key={c.key} className="whitespace-nowrap px-2 py-2 text-slate-800">
                        {cell(row[c.key], c.key)}
                      </td>
                    ))}
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => pick(row)}
                        className="min-h-[36px] rounded-md border border-teal-700 px-3 text-teal-800 disabled:opacity-60"
                      >
                        Chọn
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </div>
  );
}

function Section({ section }: { section: ParitySection }) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init = Object.fromEntries(
      (section.fields ?? []).map((f) => [f.name, f.defaultValue ?? '']),
    );
    for (const f of section.fields ?? []) {
      if (f.derivedFrom) init[f.name] = init[f.derivedFrom] ?? '';
    }
    return init;
  });
  // dot-1438: đổi field nguồn thì field derivedFrom đi theo ngay (như gốc
  // zcs keyup/blur/change -> sycs), không để hai giá trị lệch nhau.
  const setField = (name: string, value: string) =>
    setValues((v) => {
      const next = { ...v, [name]: value };
      for (const f of section.fields ?? []) {
        if (f.derivedFrom === name) next[f.name] = value;
      }
      return next;
    });
  // dot-1754: khóa đích của selector chỉ ghi qua chọn dòng thật.
  const selectorTargets = new Set((section.selectors ?? []).map((s) => s.targetField));
  const [rows, setRows] = useState<Row[] | null>(null);
  const [records, setRecords] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // dot-1700: Section POST parity gồm action ghi tiền/BHYT — Enter trong ô
  // nhập submit lại khi nút đã disabled (cùng lớp Login dot-1692), bấm
  // rowAction lúc submit đang chạy (và ngược lại), autoLoad chồng submit
  // tay: mỗi lần đều gửi ghi lần 2 / kết quả cũ ghi đè. busyRef khóa cả 3
  // cửa vào (submit/rowAction/autoLoad); run() nội bộ (reload sau
  // rowAction) không qua khóa. Payload/confirm/validate giữ nguyên.
  const busyRef = useRef(false);
  // dot-1398: snapshot params đã gửi thành công — cột catalog theo loại
  // đã tra, không nhảy cột khi người dùng đang gõ lại field.
  const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(null);

  const run = useCallback(
    async (rawParams: Record<string, unknown>): Promise<boolean> => {
      setLoading(true);
      setError(null);
      // dot-1825: field keyword (54 section tra cuu) gui nguyen van nen
      // tu khoa toan khoang trang thanh khoa that gui xuong Sett.API
      // (LIKE khoang trang -> rong gia) va quanh khoang trang khong
      // khop — moi search khac cua portal + SelectorBlock deu trim
      // keyword. Chi trim dung field keyword; field ghi tien/BHYT va
      // khoa khac giu nguyen payload nhu cu.
      const params =
        typeof rawParams.keyword === 'string'
          ? { ...rawParams, keyword: rawParams.keyword.trim() }
          : rawParams;
      try {
        const json = await callParity(section.action, params);
        const parsed = toRows(json.data);
        setSubmitted(params);
        setRows(parsed.rows);
        setRecords(parsed.records);
        setMsg(bffNoteText(json.msg));
        return true;
      } catch (e) {
        // dot-469: xóa msg thành công cũ để không hiện cạnh lỗi mới.
        setMsg(null);
        setError(friendlyErrorMessage(e, 'Lỗi không xác định'));
        setRows(null);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [section.action],
  );

  useEffect(() => {
    if (section.autoLoad && !busyRef.current) {
      busyRef.current = true;
      void run(values).finally(() => {
        busyRef.current = false;
      });
    }
  }, [section.autoLoad]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // dot-1700: đang chạy thì bỏ qua submit lại (Enter) ngay từ đầu —
    // validate-rỗng lúc này cũng không đặt lỗi để kết quả đang chạy ghi đè.
    if (busyRef.current) return;
    const missing = (section.fields ?? []).find((f) => f.required && !(values[f.name] ?? '').trim());
    if (missing) {
      setError(
        selectorTargets.has(missing.name)
          ? `Vui lòng chọn ${missing.label} bằng tra cứu phía trên`
          : `Vui lòng nhập ${missing.label}`,
      );
      return;
    }
    // dot-289: số âm/không hữu hạn chặn bằng thông báo tiếng Việt (form noValidate,
    // không để validation gốc trình duyệt hiện thông báo theo locale).
    // dot-1675: Number() nhận "1e3" (gõ được trong input number) /"0x10"
    // thành 1000/16 rồi gửi chuỗi thô xuống ghi tiền/BHYT (zfje/price/
    // zcs) — chỉ thập phân thuần như tiền API dot-1664; giá trị thật
    // (.5/5./+3/0) giữ nguyên payload.
    // dot-2096: phân loại theo step — int gốc (jsnm/patid/year/month/
    // zcs/qsfph...) chặn lẻ/vượt int32, decimal tiền/tỷ lệ (zfje/price/
    // bl/bxbl) chặn hex/scientific/vượt decimal.MaxValue (Dec backend
    // lặng lẽ về mặc định khi parse hỏng), tiền lẻ hợp lệ giữ nguyên.
    const badNum = (section.fields ?? []).find(
      (f) => f.type === 'number' &&
        settNumberFieldErrorKind(f.step, values[f.name] ?? '') !== null,
    );
    if (badNum) {
      const kind = settNumberFieldErrorKind(badNum.step, values[badNum.name] ?? '');
      setError(
        kind === 'integer'
          ? `Trường ${badNum.label} phải là số nguyên`
          : kind === 'int32'
            ? `Trường ${badNum.label} vượt quá giới hạn số nguyên`
            : kind === 'decimal-max'
              ? `Trường ${badNum.label} vượt quá giới hạn số thập phân`
              : `Trường ${badNum.label} phải là số không âm`,
      );
      return;
    }
    // dot-1675: ngày không tồn tại (defaultValue hỏng 31/02) gửi xuống
    // ghi BHYT/báo cáo thành ngày lăn tháng phía gốc — chặn như dot-1664.
    const badDate = (section.fields ?? []).find(
      (f) => f.type === 'date' && (values[f.name] ?? '').trim() !== '' &&
        (!/^\d{4}-\d{2}-\d{2}$/.test((values[f.name] ?? '').trim()) ||
          hasNonexistentIsoDate((values[f.name] ?? '').trim())),
    );
    if (badDate) {
      setError(`Trường ${badDate.label} phải là ngày hợp lệ`);
      return;
    }
    busyRef.current = true;
    try {
      if (section.confirm && !window.confirm(section.confirm)) return;
      await run(values);
    } finally {
      busyRef.current = false;
    }
  }

  async function onRowAction(row: Row) {
    if (!section.rowAction) return;
    // dot-1700: submit/autoLoad đang chạy thì không gửi rowAction chồng;
    // lỗi thiếu khóa lúc đang chạy cũng không đặt để bị ghi đè.
    if (busyRef.current) return;
    // dot-1637: dòng thiếu khóa (key vắng/rỗng/toàn khoảng trắng/object/
    // array/bool/Infinity) trước đây vẫn confirm rồi gửi param
    // undefined/object xuống action xóa/hủy — khóa thật (chuỗi có nội
    // dung/số hữu hạn, giữ nguyên giá trị + kiểu như cũ) mới được gửi.
    const keyValue = row[section.rowAction.rowKey];
    if (
      !(
        (typeof keyValue === 'string' && keyValue.trim() !== '') ||
        (typeof keyValue === 'number' && Number.isFinite(keyValue))
      )
    ) {
      setError('Dòng đã chọn thiếu khóa, không thực hiện thao tác');
      return;
    }
    busyRef.current = true;
    try {
      if (!window.confirm(section.rowAction.confirm)) return;
      setLoading(true);
      setError(null);
      try {
        const json = await callParity(section.rowAction.action, {
          [section.rowAction.paramKey]: keyValue,
        });
        const actionMsg = bffNoteText(json.msg) ?? 'Đã thực hiện';
        setMsg(actionMsg);
        // dot-469: reload danh sách không được nuốt msg của thao tác vừa xong.
        if (await run(values)) setMsg(actionMsg);
      } catch (e) {
        setMsg(null);
        setError(friendlyErrorMessage(e, 'Lỗi không xác định'));
      } finally {
        setLoading(false);
      }
    } finally {
      busyRef.current = false;
    }
  }

  const columns = section.catalogColumns
    ? settCatalogColumns(section.catalogColumns, submitted?.catalog, rows ?? [])
    : section.columns;

  return (
    <section className="mt-6 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">{section.title}</h2>
      {(section.selectors ?? []).map((s) => (
        <SelectorBlock
          key={s.targetField + s.action}
          selector={s}
          currentValue={values[s.targetField] ?? ''}
          onPick={setField}
        />
      ))}
      <form noValidate onSubmit={onSubmit} className="mt-3 flex flex-wrap items-end gap-3">
        {(section.fields ?? []).map((f) => (
          <label key={f.name} className="flex min-w-[160px] flex-1 flex-col gap-1 text-sm font-medium text-slate-800">
            {f.label}
            {f.type === 'textarea' ? (
              <textarea rows={3} value={values[f.name] ?? ''} placeholder={f.placeholder} aria-required={f.required || undefined}
                onChange={(e) => setField(f.name, e.target.value)}
                className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600" />
            ) : f.type === 'checkbox' ? (
              <input type="checkbox" checked={(values[f.name] ?? f.defaultValue ?? '0') === '1' || values[f.name] === 'true'}
                onChange={(e) => setField(f.name, e.target.checked ? '1' : '0')} className="h-5 w-5" />
            ) : f.type === 'select' ? (
              <select
                value={values[f.name] ?? ''}
                aria-required={f.required || undefined}
                onChange={(e) => setField(f.name, e.target.value)}
                className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              >
                {(f.options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : (
              <input
                type={f.type ?? 'text'}
                min={f.type === 'number' ? 0 : undefined}
                step={f.type === 'number' ? (f.step ?? 'any') : undefined}
                value={values[f.name] ?? ''}
                placeholder={f.placeholder}
                readOnly={!!f.derivedFrom || selectorTargets.has(f.name)}
                aria-required={f.required || undefined}
                onChange={(e) => setField(f.name, e.target.value)}
                className={`min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600${f.derivedFrom || selectorTargets.has(f.name) ? ' bg-slate-100 text-slate-600' : ''}`}
              />
            )}
          </label>
        ))}
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] rounded-md bg-teal-700 px-4 font-medium text-white disabled:opacity-60"
        >
          {loading ? 'Đang xử lý…' : (section.submitLabel ?? 'Tra cứu')}
        </button>
      </form>
      {msg ? <p className="mt-3 text-sm text-teal-800">{msg}</p> : null}
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {rows !== null ? (
        <div className="mt-3">
          <p className="text-sm text-slate-600">
            {records !== null ? `Tổng số bản ghi: ${records}` : ''}
            {rows.length === 0 ? ' — không có dữ liệu khớp (kết quả thật từ Sett.API).' : ''}
          </p>
          {rows.length > 0 ? (
            <div className="mt-2 overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c.key} className="border-b border-slate-200 px-2 py-2 text-left font-semibold text-slate-800">
                        {c.label}
                      </th>
                    ))}
                    {section.rowAction ? <th className="border-b border-slate-200 px-2 py-2 text-left">Thao tác</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className="odd:bg-slate-50">
                      {columns.map((c) => (
                        <td key={c.key} className="whitespace-nowrap px-2 py-2 text-slate-800">
                          {cell(row[c.key], c.key)}
                        </td>
                      ))}
                      {section.rowAction ? (
                        <td className="px-2 py-2">
                          {section.rowAction.hideWhen?.values.includes(bffKeyText(row[section.rowAction.hideWhen.key]) ?? '') ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => void onRowAction(row)}
                            className="min-h-[36px] rounded-md border border-red-300 px-3 text-red-700 disabled:opacity-60"
                          >
                            {section.rowAction.label}
                          </button>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export function SettParityPanel({ sections }: { sections: ParitySection[] }) {
  return (
    <div>
      {sections.map((s) => (
        <Section key={s.title + s.action} section={s} />
      ))}
    </div>
  );
}
