'use client';

import { useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import type { ChungTuColumn } from '@/lib/chung-tu';
import {
  YY_TOP_CODES, YY_VARIANTS, buildYyQuery, defaultYyValues, validateYySearch,
} from '@/lib/mua-hang-yy';

/**
 * Tra cứu mua hàng YY động (dot-1467): chọn mã YY -> ô tìm + cột +
 * formatter + guard đúng view QueryYY* gốc (lib/mua-hang-yy). Gốc
 * không tự tải lưới khi mở trang (//gridList()) nên trang chỉ gọi
 * YyQuery khi bấm Tra cứu; YY155/YY158 là chi tiết của dòng
 * YY154/YY157 như gốc, không phải mã chọn trực tiếp.
 */

type Row = Record<string, unknown>;

const inputCls =
  'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white';
const btn2Cls = 'min-h-[36px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700';

function cell(c: ChungTuColumn, v: unknown): string {
  if (c.format && v != null && v !== '') {
    const label = c.format[String(v)];
    if (label) return label;
  }
  return formatCellValue(v, c.key);
}

async function fetchYy(code: string, values: Record<string, string>): Promise<Row[]> {
  const qs = new URLSearchParams({ action: 'YyQuery', ...buildYyQuery(code, values) });
  const res = await fetch(`/api/herp?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as
    { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || !json?.ok) throw new Error(json?.error || `Lỗi ${res.status}`);
  return Array.isArray(json.data) ? (json.data as Row[]) : [];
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
                <td key={c.key} className="px-2 py-2 text-slate-800">{cell(c, r[c.key])}</td>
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
  const variant = YY_VARIANTS[code];

  function changeCode(next: string) {
    setCode(next);
    setValues(defaultYyValues(next));
    setRows(null);
    setDetail(null);
    setError('');
  }

  async function search() {
    const guard = validateYySearch(code, values);
    if (guard) { setError(guard); return; }
    const confirmSpec = variant.confirmWhenAllEmpty;
    if (confirmSpec
      && confirmSpec.fields.every((f) => !(values[f] ?? '').trim())
      && !window.confirm(confirmSpec.message)) {
      return;
    }
    setLoading(true);
    setError('');
    setDetail(null);
    try {
      setRows(await fetchYy(code, values));
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      setRows(null);
    } finally {
      setLoading(false);
    }
  }

  async function showDetail(row: Row) {
    if (!variant.detail) return;
    const { code: detailCode, param } = variant.detail;
    const value = String(row[param] ?? '').trim();
    if (!value) {
      setError(`Dòng đã chọn không có ${param} để lấy chi tiết YY${detailCode}`);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setDetail({ code: detailCode, rows: await fetchYy(detailCode, { [param]: value }) });
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được chi tiết'));
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }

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
            {f.type === 'select' ? (
              <select
                className={inputCls}
                value={values[f.name] ?? ''}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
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
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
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
            <button type="button" className={btn2Cls} onClick={() => setDetail(null)}>Đóng</button>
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
