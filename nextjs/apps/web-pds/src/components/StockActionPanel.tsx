'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useRef, useState } from 'react';
import { fetchParityOptions, type SelectOption } from '@/lib/yfbm-options';
import { stockResultCellText, stockResultRows } from '@/lib/stock-result-cell';
import { pdsNumberFieldErrorKind } from '@/lib/form-number';
import { AppButton } from '@his-next/ui-web';

/**
 * dot-151 — form thao tác lõi kho PDS (nhập/xuất/chuyển/trả/kiểm kê/phát thuốc).
 * Gửi đúng tham số action gốc qua BFF /api/pds/parity (allowlist).
 * Trường `json` là chi tiết phiếu dạng mảng/object đúng cấu trúc entity gốc
 * (crkdjmx, djInfoDTO, resultObjArr...) — backend validate như Web gốc,
 * lỗi hiện nguyên thông điệp tiếng Việt, không bịa kết quả.
 */
export interface StockField {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'json' | 'checkbox';
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
  /** Bước nhập số (vd '1' cho số nguyên); mặc định 'any' để nhập thập phân giá. */
  step?: string;
  options?: { value: string; label: string }[];
  /** dot-1487: options động từ endpoint allowlist (kho theo phiên). */
  optionsEndpoint?: string;
  optionsParams?: Record<string, unknown>;
  idField?: string;
  textField?: string;
  /** Mặc định phần tử đầu options động (gốc CurrentYfbm = FirstOrDefault);
   * chỉ cho "kho hiện tại", kho đích/nhận/xuất phải tự chọn. */
  defaultFirstOption?: boolean;
  /**
   * dot-1622: options phụ thuộc field khác trong cùng panel (rkbm đích
   * GetTheLowerYfbmCodeList theo yfbmCode kho hiện tại). Map param ->
   * tên field nguồn; đổi nguồn thì xóa giá trị phụ thuộc, nạp lại.
   */
  optionsParamsFromField?: Record<string, string>;
  /** dot-1622: nhãn khi options động rỗng (mặc định giữ nhãn kho dot-1487). */
  emptyOptionsLabel?: string;
}

export interface StockResultColumn {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  labels?: Record<string, string>;
}

export interface StockActionConfig {
  title: string;
  endpoint: string;
  fields: StockField[];
  /**
   * dot-1385: panel đọc (kết quả mảng/object) khai cột tường minh theo
   * VO/SQL/colModel gốc — chỉ hiện các cột này, không đổ JSON thô
   * (lộ OrganizeId/khóa kỹ thuật). Panel ghi không khai: giữ thông điệp cũ.
   */
  resultColumns?: StockResultColumn[];
  resultEmptyText?: string;
  fixedParams?: Record<string, unknown>;
  submitLabel?: string;
  confirmText?: string;
  note?: string;
}

export function StockActionPanel({ config }: { config: StockActionConfig }) {
  const [form, setForm] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.fields.map((f) => [f.name, f.defaultValue ?? ''])),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [resultRows, setResultRows] = useState<Record<string, unknown>[] | null>(null);
  const [options, setOptions] = useState<Record<string, SelectOption[]>>({});
  // dot-1967: seq theo field cho options phụ thuộc — đổi kho nguồn 2 lần
  // liên tiếp, options của nguồn cũ không đè nguồn mới.
  const optionsSeqRef = useRef<Record<string, number>>({});

  useEffect(() => {
    void (async () => {
      const values: Record<string, string> = Object.fromEntries(
        config.fields.map((f) => [f.name, f.defaultValue ?? '']),
      );
      const loadOptions = async (f: StockField) => {
        if (!f.optionsEndpoint) return;
        try {
          const fromField = Object.fromEntries(
            Object.entries(f.optionsParamsFromField ?? {}).map(([param, source]) => [
              param,
              values[source] ?? '',
            ]),
          );
          const opts = await fetchParityOptions(
            f.optionsEndpoint,
            { ...(f.optionsParams ?? {}), ...fromField },
            f.idField ?? 'id',
            f.textField ?? 'text',
          );
          setOptions((prev) => ({ ...prev, [f.name]: opts }));
          if (f.defaultFirstOption && opts[0] && !values[f.name]) {
            values[f.name] = opts[0].value;
            setForm((prev) => (prev[f.name] ? prev : { ...prev, [f.name]: opts[0].value }));
          }
        } catch {
          /* lookup lỗi: select trống trung thực, trường bắt buộc chặn gửi */
          setOptions((prev) => ({ ...prev, [f.name]: [] }));
        }
      };
      const dynamic = config.fields.filter((f) => f.optionsEndpoint);
      // dot-1622: field phụ thuộc nạp sau field nguồn có mặc định.
      await Promise.all(dynamic.filter((f) => !f.optionsParamsFromField).map(loadOptions));
      await Promise.all(dynamic.filter((f) => f.optionsParamsFromField).map(loadOptions));
    })();
    // Chỉ nạp options một lần khi mount.
  }, []);

  async function submit() {
    const params: Record<string, unknown> = { ...(config.fixedParams ?? {}) };
    for (const f of config.fields) {
      const v = (form[f.name] ?? '').trim();
      if (f.required && !v) {
        setError(`Vui lòng nhập ${f.label}`);
        return;
      }
      if (!v) continue;
      if (f.type === 'json') {
        try {
          params[f.name] = JSON.parse(v);
        } catch {
          setError(`${f.label}: JSON không hợp lệ`);
          return;
        }
      } else if (f.type === 'number') {
        // dot-2098: panel này bị sót dot-2095 (chỉ ParityPanel) —
        // djlx/operationType/type int gốc gõ 1.5/2147483648/echo
        // 0x10 qua finite>=0 thành bind int lỗi/trunc/mã giả.
        // Cùng guard spec backend pdsNumberFieldErrorKind.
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
        params[f.name] = Number(v);
      } else {
        params[f.name] = v;
      }
    }
    if (config.confirmText && !window.confirm(config.confirmText)) return;
    setBusy(true);
    setError('');
    setResult('');
    setResultRows(null);
    try {
      const res = await fetch('/api/pds/parity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: config.endpoint, params }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: unknown;
        error?: string;
      } | null;
      if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
      if (config.resultColumns && (json.data === null || json.data === undefined)) {
        setResultRows([]);
      } else if (config.resultColumns && Array.isArray(json.data)) {
        setResultRows(stockResultRows(json.data)); // dot-2053
      } else if (
        config.resultColumns &&
        json.data !== null &&
        typeof json.data === 'object'
      ) {
        setResultRows(stockResultRows(json.data)); // dot-2053
      } else {
        const text =
          json.data === null || json.data === undefined
            ? 'Đã thực hiện thành công.'
            : typeof json.data === 'string'
              ? json.data
              : 'Đã thực hiện thành công.';
        setResult(text);
      }
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Thực hiện thất bại'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-md border border-slate-200 p-4">
      <h2 className="text-base font-semibold text-slate-900">{config.title}</h2>
      {config.note ? <p className="mt-1 text-sm text-slate-500">{config.note}</p> : null}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {config.fields.map((f) => (
          <label
            key={f.name}
            className={`flex flex-col gap-1 text-sm ${f.type === 'json' ? 'sm:col-span-2' : ''}`}
          >
            <span className="font-medium text-slate-700">
              {f.label}
              {f.required ? ' *' : ''}
            </span>
            {f.type === 'checkbox' ? (
              <input type="checkbox" checked={(form[f.name] ?? '0') === '1'}
                onChange={(e) => setForm({ ...form, [f.name]: e.target.checked ? '1' : '0' })} className="h-5 w-5" />
            ) : f.type === 'select' || f.optionsEndpoint ? (
              <select
                className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
                required={f.required}
                value={form[f.name] ?? ''}
                onChange={(e) => {
                  const next = { ...form, [f.name]: e.target.value };
                  // dot-1622: đổi field nguồn (kho hiện tại) -> xóa giá
                  // trị phụ thuộc cũ (rkbm đích) + nạp lại options.
                  const dependents = config.fields.filter(
                    (d) =>
                      d.optionsEndpoint &&
                      Object.values(d.optionsParamsFromField ?? {}).includes(f.name),
                  );
                  for (const d of dependents) next[d.name] = '';
                  setForm(next);
                  for (const d of dependents) {
                    const seq = (optionsSeqRef.current[d.name] ?? 0) + 1;
                    optionsSeqRef.current[d.name] = seq;
                    const isLatest = () => optionsSeqRef.current[d.name] === seq;
                    const fromField = Object.fromEntries(
                      Object.entries(d.optionsParamsFromField ?? {}).map(([param, source]) => [
                        param,
                        next[source] ?? '',
                      ]),
                    );
                    void fetchParityOptions(
                      d.optionsEndpoint!,
                      { ...(d.optionsParams ?? {}), ...fromField },
                      d.idField ?? 'id',
                      d.textField ?? 'text',
                    )
                      .then((opts) => {
                        if (isLatest()) setOptions((prev) => ({ ...prev, [d.name]: opts }));
                      })
                      .catch(() => {
                        if (isLatest()) setOptions((prev) => ({ ...prev, [d.name]: [] }));
                      });
                  }
                }}
              >
                <option value="">
                  {f.optionsEndpoint && options[f.name]?.length === 0
                    ? (f.emptyOptionsLabel ?? 'Chưa có kho được gán')
                    : 'Chưa chọn'}
                </option>
                {(f.options ?? options[f.name] ?? []).map((o) => (
                  <option key={o.value} value={o.value}>
                    {f.optionsEndpoint ? `${o.label} (${o.value})` : o.label}
                  </option>
                ))}
              </select>
            ) : f.type === 'json' ? (
              <textarea
                className="min-h-[96px] rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
                required={f.required}
                value={form[f.name] ?? ''}
                placeholder={f.placeholder}
                onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
              />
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
      <div className="mt-4">
        <AppButton loading={busy} onClick={() => void submit()}>
          {config.submitLabel ?? 'Thực hiện'}
        </AppButton>
      </div>
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {result ? (
        <p className="mt-3 break-words rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
          {result}
        </p>
      ) : null}
      {resultRows && config.resultColumns ? (
        resultRows.length === 0 ? (
          <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {config.resultEmptyText ?? 'Chưa có dữ liệu.'}
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">{config.title}</caption>
              <thead>
                <tr>
                  {config.resultColumns.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      className={`border-b border-slate-200 px-2 py-1 font-semibold text-slate-700 ${
                        c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''
                      }`}
                    >
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resultRows.slice(0, 100).map((row, i) => (
                  <tr key={i}>
                    {config.resultColumns!.map((c) => {
                      // dot-2053: ô scalar, hết '[object Object]'/nhãn giả từ mảng.
                      const s = stockResultCellText(c.labels, row[c.key]);
                      return (
                        <td
                          key={c.key}
                          className={`border-b border-slate-100 px-2 py-1 text-slate-800 ${
                            c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''
                          }`}
                        >
                          {s}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {resultRows.length > 100 ? (
              <p className="mt-1 text-xs text-slate-500">
                Hiển thị 100 dòng đầu trên tổng {resultRows.length} dòng.
              </p>
            ) : null}
          </div>
        )
      ) : null}
    </section>
  );
}
