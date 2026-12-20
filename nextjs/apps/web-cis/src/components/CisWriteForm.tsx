'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { CIS_WRITE_ACTIONS, coerceWriteArgs } from '@/lib/cis-write';
import { errorText, firstNonBlank } from '@/lib/text-normalize';

/**
 * dot-149: form ghi thật CIS — action chính của controller .NET gốc, field
 * đúng tên tham số gốc, gọi BFF /api/cis/write (allowlist) → domain gốc.
 * Kết quả/lỗi backend hiện nguyên văn; action không đảo ngược có cảnh báo
 * và phải tích xác nhận mới gửi được.
 */
export function CisWriteForm({ slug }: { slug: string }) {
  // dot-1652: slug 'constructor' lấy hàm prototype, actions.find vỡ.
  const actions = Object.hasOwn(CIS_WRITE_ACTIONS, slug.trim())
    ? (CIS_WRITE_ACTIONS[slug.trim()] ?? [])
    : [];
  const [actionName, setActionName] = useState(actions[0]?.action ?? '');
  const cfg = actions.find((a) => a.action === actionName) ?? actions[0];
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const submittingRef = useRef(false);

  if (!cfg) return null;

  async function submit() {
    const coerced = coerceWriteArgs(cfg, values);
    if ('error' in coerced) { setError(coerced.error); setResult(null); return; }
    if (cfg.irreversible && !confirm) {
      setError('Thao tác này ghi thật và không đảo ngược tự động — tích xác nhận trước khi gửi.');
      setResult(null);
      return;
    }
    // dot-1640: Enter đúp từng ghi 2 lần cùng action.
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/cis/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, action: cfg.action, args: coerced.args }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: unknown }
        | null;
      // dot-463: HTTP lỗi không được báo thành công dù body có ok:true.
      if (!res.ok || json?.ok !== true) throw new Error(errorText('Lỗi ghi dữ liệu', json?.error));
      // dot-1619: kết quả chuỗi chỉ-khoảng-trắng hiện 'Thành công' thay
      // hộp kết quả trắng; đệm trim như errorText.
      setResult(
        typeof json.data === 'string'
          ? firstNonBlank(json.data) || 'Thành công'
          : JSON.stringify(json.data ?? { ok: true }, null, 2),
      );
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  const inputCls = 'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';

  return (
    <section className="mt-4 rounded-md border border-teal-200 bg-white p-4" aria-label="Biểu mẫu ghi CIS">
      <h2 className="text-lg font-semibold text-slate-900">Ghi dữ liệu</h2>
      <label className="mt-3 flex flex-col gap-1 text-sm font-medium text-slate-800">
        Thao tác
        <select
          name="action"
          aria-label="Thao tác"
          disabled={loading}
          value={cfg.action}
          onChange={(e) => { setActionName(e.target.value); setValues({}); setConfirm(false); setError(null); setResult(null); }}
          className={inputCls}
        >
          {actions.map((a, ai) => (
            <option key={`${a.action}-${ai}`} value={a.action}>{a.title}</option>
          ))}
        </select>
      </label>
      <p className="mt-2 text-sm text-slate-600">{cfg.note}</p>
      <form
        noValidate
        className="mt-3 flex flex-col gap-4"
        onSubmit={(e) => { e.preventDefault(); void submit(); }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          {cfg.fields.map((f, fi) => (
            <label key={`${f.name}-${fi}`} className={`flex flex-col gap-1 text-sm font-medium text-slate-800 ${f.type === 'json' || f.type === 'textarea' ? 'md:col-span-2' : ''}`}>
              {f.label}{f.required ? ' *' : ''}
              {f.type === 'json' || f.type === 'textarea' ? (
                <textarea
                  name={f.name}
                  aria-label={f.label}
                  value={values[f.name] ?? ''}
                  placeholder={f.placeholder}
                  rows={4}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                  className={`${inputCls} py-2 ${f.type === 'json' ? 'font-mono text-sm' : ''}`}
                />
              ) : f.options ? (
                <select
                  name={f.name}
                  aria-label={f.label}
                  value={values[f.name] ?? ''}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                  className={inputCls}
                >
                  {f.options.map((o, oi) => <option key={`${o.value}-${oi}`} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input
                  name={f.name}
                  aria-label={f.label}
                  type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'datetime' ? 'datetime-local' : 'text'}
                  min={f.type === 'number' ? 0 : undefined}
                  step={f.type === 'number' ? 'any' : undefined}
                  value={values[f.name] ?? ''}
                  placeholder={f.placeholder}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                  className={inputCls}
                />
              )}
            </label>
          ))}
        </div>
        {cfg.irreversible && (
          <label className="flex items-start gap-2 text-sm text-amber-800">
            <input name="confirm" aria-label="Xác nhận ghi thật vào dữ liệu bệnh nhân" type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-1 h-4 w-4" />
            Tôi xác nhận ghi thật vào dữ liệu bệnh nhân (không đảo ngược tự động).
          </label>
        )}
        <div>
          <AppButton type="submit" disabled={loading}>
            {loading ? 'Đang ghi…' : 'Ghi dữ liệu'}
          </AppButton>
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}
      {result !== null && (
        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">{result}</pre>
      )}
    </section>
  );
}
