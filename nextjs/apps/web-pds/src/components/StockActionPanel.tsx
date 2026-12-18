'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useState } from 'react';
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
}

export interface StockActionConfig {
  title: string;
  endpoint: string;
  fields: StockField[];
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
        const n = Number(v);
        if (v.trim() && (!Number.isFinite(n) || n < 0)) {
          setError(`Trường ${f.label} phải là số không âm`);
          return;
        }
        params[f.name] = n;
      } else {
        params[f.name] = v;
      }
    }
    if (config.confirmText && !window.confirm(config.confirmText)) return;
    setBusy(true);
    setError('');
    setResult('');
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
      if (!res.ok || !json?.ok) throw new Error(json?.error || `Lỗi ${res.status}`);
      const text =
        json.data === null || json.data === undefined
          ? 'Đã thực hiện thành công.'
          : typeof json.data === 'string'
            ? json.data
            : JSON.stringify(json.data).slice(0, 600);
      setResult(text);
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
            ) : f.type === 'select' ? (
              <select
                className="min-h-[44px] rounded-md border border-slate-300 px-3 py-2"
                value={form[f.name] ?? ''}
                onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
              >
                <option value="">Chưa chọn</option>
                {(f.options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.type === 'json' ? (
              <textarea
                className="min-h-[96px] rounded-md border border-slate-300 px-3 py-2 font-mono text-xs"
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
    </section>
  );
}
