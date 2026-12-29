'use client';

import { useEffect, useRef, useState } from 'react';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2735 X-36
import {
  agriFill,
  fetchAgriCategories,
  filterAgriCategories,
  mzzybzLabel,
  type AgriCategoryRow,
  type AgriFetch,
} from './agri-select';

/**
 * dot-2410 (A225): panel tra cứu phân loại BH nông nghiệp hiệu lực
 * của tổ chức phiên đúng bindSelect #nbdlCode dlCode/dlmc của form
 * hạng mục phí gốc, sắp theo thứ tự px. Chọn một dòng để xem giá
 * trị sẽ điền; chỉ đọc.
 */

const browserFetch: AgriFetch = (input, init) => fetch(input, init);
const RENDER_CAP = 100;
// dot-3305 premium thanh toán: ô nhập/nút/bảng nâng cấp trình bày
// (bo góc lớn, vòng focus rõ, nút gradient, đầu bảng đậm) — giữ
// nguyên id, handler, form-binding và dữ liệu thật bên dưới.
const inputCls =
  'min-h-[48px] w-full min-w-0 rounded-2xl border border-slate-300 bg-white/95 px-3.5 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 hover:border-teal-400 focus:border-teal-600 focus:outline-none focus:ring-4 focus:ring-teal-600/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15';
const btnCls =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-teal-800 to-cyan-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none';
const thCls = 'sticky top-0 z-10 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-800 px-3 py-3.5 text-left text-[13px] font-bold uppercase tracking-wider text-white shadow-[inset_0_-2px_0_rgba(110,231,183,0.55)] first:rounded-tl-2xl last:rounded-tr-2xl sm:first:rounded-tl-[20px] sm:last:rounded-tr-[20px]';
const tdCls = 'px-3 py-2.5 align-top text-slate-800';

export function AgriSelectClient() {
  const [rows, setRows] = useState<AgriCategoryRow[] | null>(null);
  const [keyword, setKeyword] = useState('');
  const [selectedCode, setSelectedCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestRef = useRef(0);

  // dot-2811 (review146 X-21): nút Tải disabled={busy} làm
  // focus rơi BODY suốt chu kỳ tải, tải xong không ai trả —
  // pending {gốc, panel} + armed gate theo chu kỳ busy thật,
  // chỉ trả khi focus đã rơi BODY (mẫu dot-2752/2758).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else document.getElementById(target.fallbackId)?.focus();
    }
  }, [busy]);

  const filtered = rows ? filterAgriCategories(rows, keyword) : [];
  const selected = rows?.find((r) => r.dlCode === selectedCode) ?? null;
  // dot-2917 (review162 X-36): select luôn mounted như
  // ProductUnit — driver r161 thấy "options rỗng" khi chưa bấm
  // Tải, không phân biệt chưa tải với rỗng thật của tổ chức
  // phiên; prompt ghi rõ trạng thái, disabled tới khi có dòng.
  const selectPrompt = busy
    ? 'Đang tải danh sách…'
    : error
      ? 'Không tải được danh sách — chưa xác định'
      : rows === null
        ? 'Chưa tải danh sách — bấm nút Tải phía trên'
        : rows.length === 0
          ? 'Cơ sở hiện tại chưa có phân loại BH nông nghiệp nào đang hiệu lực (rỗng thật).'
          : filtered.length === 0
            ? 'Không có phân loại nào khớp từ khóa.'
            : '==Vui lòng chọn==';

  async function load() {
    pendingFocusRef.current = { id: 'agri-load-btn', fallbackId: 'agri-results' };
    const token = ++requestRef.current;
    setBusy(true);
    setError('');
    // dot-2673 (review124 X-36): xóa rows/selection cũ khi tải
    // lại để bảng + nhãn đếm + preview lần trước không hiện
    // suốt lúc tải (lỗi tải đã xóa rows như cũ).
    setRows(null);
    setSelectedCode('');
    try {
      const data = await fetchAgriCategories(browserFetch);
      if (requestRef.current === token) {
        setRows(data);
        setSelectedCode('');
      }
    } catch (e) {
      if (requestRef.current === token) {
        setRows(null);
        setError(e instanceof Error && e.message ? e.message : 'Không gọi được API gốc');
      }
    } finally {
      if (requestRef.current === token) setBusy(false);
    }
  }

  return (
    <section aria-labelledby="agri-select-heading" className="his-surface relative mt-6 space-y-4 overflow-hidden rounded-3xl border-emerald-100 sm:rounded-[28px] bg-gradient-to-br from-white via-white to-emerald-50/70 p-5 shadow-[0_28px_60px_-28px_rgba(2,44,34,0.55)] ring-1 ring-emerald-900/5 sm:p-6">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-800 via-teal-600 to-cyan-500" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border-[16px] border-emerald-100/60" />
      <div>
        <h2 id="agri-select-heading" className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-emerald-800 to-teal-700 text-white shadow-lg shadow-teal-900/25 ring-1 ring-white/40"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></svg></span>
          Phân loại hiệu lực cho hạng mục phí
        </h2>
        <p className="text-sm text-slate-600">
          Danh mục phân loại BH nông nghiệp đang hiệu lực của cơ sở hiện tại mà
          form hạng mục phí gốc dùng cho ô phân loại BH nông nghiệp, theo thứ tự
          đã khai. Panel chỉ đọc để đối chiếu trước khi nhập; không ghi dữ liệu.
        </p>
        {error ? <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-gradient-to-r from-red-50 to-white px-4 py-3 text-sm font-medium text-red-800 shadow-[0_14px_30px_-18px_rgba(185,28,28,0.55)]"><svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg><span>{error}</span></p> : null}
      </div>
      {/* dot-3305: thẻ KPI từ dữ liệu thật đã tải (tổng phân loại
          hiệu lực, đang hiển thị sau lọc, ngoại trú/nội trú trong
          danh sách, đã chọn hay chưa); chưa tải hiện dấu gạch. */}
      <ul data-testid="agri-kpi" className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số phân loại bảo hiểm nông nghiệp">
        {[
          { value: rows === null ? '—' : String(rows.length), label: 'Phân loại đang hiệu lực đã tải', card: 'from-emerald-800 via-teal-700 to-cyan-700 shadow-emerald-900/40' },
          { value: rows === null ? '—' : String(filtered.length), label: 'Đang hiển thị sau khi lọc từ khóa', card: 'from-teal-800 via-teal-700 to-cyan-700 shadow-teal-900/40' },
          { value: rows === null ? '—' : `${rows.filter((r) => r.mzzybz === '1').length} ngoại trú · ${rows.filter((r) => r.mzzybz === '2').length} nội trú`, label: 'Cờ ngoại trú/nội trú trong danh sách đã tải', card: 'from-cyan-800 via-sky-700 to-blue-700 shadow-sky-900/40' },
          { value: selected ? selected.dlmc : 'Chưa chọn', label: 'Phân loại đang chọn để đối chiếu mã', card: 'from-indigo-800 via-indigo-700 to-violet-700 shadow-indigo-900/40' },
        ].map((k, ki) => (
          <li key={k.label} className={`his-kpi group relative min-w-0 overflow-hidden rounded-[20px] border-0 bg-gradient-to-br p-4 pt-6 text-right text-white shadow-[0_20px_40px_-16px] ring-1 ring-white/25 transition duration-300 hover:-translate-y-1 ${k.card}`}>
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-9 h-24 w-24 rounded-full border-[12px] border-white/10" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/15" />
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-white/70 via-white/25 to-transparent" />
            <span aria-hidden="true" className="absolute left-3 top-3 inline-flex h-6 min-w-[30px] items-center justify-center rounded-full bg-white/15 px-1.5 text-[11px] font-extrabold tracking-wider text-white/90 ring-1 ring-inset ring-white/30 tabular-nums">{String(ki + 1).padStart(2, '0')}</span>
            <p className="relative break-words pl-10 text-right text-[22px] font-extrabold leading-snug tracking-tight tabular-nums">{k.value}</p>
            <p className="relative mt-1.5 border-t border-white/20 pt-1.5 text-right text-[13px] leading-snug text-white/90">{k.label}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3 rounded-[22px] border border-emerald-100 bg-white/70 p-4 shadow-[inset_0_1px_0_#fff,0_18px_38px_-26px_rgba(2,44,34,0.5)] backdrop-blur">
        <button type="button" id="agri-load-btn" aria-controls="agri-results" className={btnCls} disabled={busy} onClick={load}>
          {busy ? 'Đang tải…' : 'Tải danh sách phân loại hiệu lực'}
        </button>
        <input
          id="agri-keyword"
          data-testid="agri-keyword"
          className={`${inputCls} max-w-md flex-1`}
          value={keyword}
          // dot-2913 (review161 X-36): đổi từ khóa xóa selection —
          // preview/announcer không hiện dòng ngoài scope lọc.
          onChange={(e) => {
            setKeyword(e.target.value);
            setSelectedCode('');
          }}
          placeholder="Tìm theo mã/tên/mã đầu chữ"
          aria-label="Tìm phân loại BH nông nghiệp"
        />
      </div>
      {/* dot-2811 (review146 X-21): vùng kết quả luôn mounted
          để aria-controls của nút Tải luôn có đích + fallback
          focus khi nút gốc không dùng được. */}
      <div id="agri-results" tabIndex={-1} role="region" aria-label="Kết quả phân loại BH nông nghiệp hiệu lực" className="space-y-3">
      {/* dot-2735 (review134 X-36): nhãn đếm 3 trạng thái bền vững
          phía trên branch loading/rỗng/bảng — idle chưa tải ghi rõ
          chưa xác định, loading/lỗi chưa xác định
          (pagedCountStateLabel showPage:false), loaded "Tổng N
          phân loại BH nông nghiệp hiệu lực" (rỗng thật Tổng 0). Không aria-live: loading
          role=status + lỗi role=alert + nhãn khớp hiện hữu đã
          announce, tránh đọc trùng. */}
      <p id="agri-count" data-testid="agri-count" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 rounded-full bg-gradient-to-r from-emerald-800 to-teal-700 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-900/25 ring-1 ring-inset ring-white/30 tabular-nums">
        {rows === null && !busy && !error
          ? 'Chưa tải danh sách — chưa xác định tổng số phân loại BH nông nghiệp hiệu lực'
          : pagedCountStateLabel({
              loading: busy,
              error,
              total: rows !== null ? rows.length : null,
              unit: 'phân loại BH nông nghiệp hiệu lực',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>
      {busy ? (
        <p role="status" className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-2 text-sm font-semibold text-emerald-900 shadow-sm ring-1 ring-inset ring-emerald-200"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 animate-spin text-teal-700" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.2-8.56" /></svg>Đang tải danh sách phân loại hiệu lực…</p>
      ) : null}
      {rows !== null && rows.length === 0 ? (
        <div className="rounded-[24px] border-2 border-dashed border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 px-4 py-10 text-center shadow-inner"><p data-testid="agri-empty" className="text-sm font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-3 h-12 w-12 rounded-full bg-white p-3 text-slate-500 shadow-md ring-1 ring-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>Cơ sở hiện tại chưa có phân loại BH nông nghiệp nào đang hiệu lực.</p></div>
      ) : null}
      <label htmlFor="agri-select" className="block max-w-md text-sm font-semibold text-slate-800">
        Chọn phân loại
        <select
          id="agri-select"
          data-testid="agri-select"
          className={`${inputCls} mt-1`}
          value={selectedCode}
          // dot-2658 (X-21): select controls preview bên dưới.
          aria-controls={selected ? 'agri-fill-preview' : undefined}
          aria-describedby="agri-count"
          onChange={(e) => setSelectedCode(e.target.value)}
          disabled={busy || rows === null || filtered.length === 0}
        >
          <option value="">{selectPrompt}</option>
          {filtered.slice(0, RENDER_CAP).map((r) => (
            <option key={r.dlCode} value={r.dlCode}>
              {r.dlmc}
            </option>
          ))}
        </select>
      </label>
      {rows !== null && rows.length > 0 ? (
        <>
          <p data-testid="agri-filtered-count" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 rounded-full bg-gradient-to-r from-teal-50 to-emerald-50 px-4 py-2 text-sm font-bold text-teal-900 shadow-sm ring-1 ring-inset ring-teal-200 tabular-nums" aria-live="polite">
            {filtered.length} phân loại khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            .
          </p>
          <div className="max-h-[72vh] overflow-auto rounded-[20px] border border-emerald-200/80 shadow-[0_22px_48px_-28px_rgba(2,44,34,0.55)] ring-1 ring-emerald-900/5" tabIndex={0} role="region" aria-label="Bảng Phân loại hiệu lực cho hạng mục phí (cuộn ngang)">
            <table className="min-w-[640px] w-full text-sm">
              <caption className="sr-only">Phân loại hiệu lực cho hạng mục phí</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Mã phân loại</th>
                  <th scope="col" className={thCls}>Tên phân loại</th>
                  <th scope="col" className={thCls}>Mã đầu chữ</th>
                  <th scope="col" className={thCls}>Ngoại trú/nội trú</th>
                  <th scope="col" className={`${thCls} text-right`}>Thứ tự</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr className="border-t border-slate-100">
                    <td colSpan={5} className={`${tdCls} bg-slate-50/70 py-10 text-center font-medium text-slate-700`}><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-3 h-12 w-12 rounded-full bg-white p-3 text-slate-500 shadow-md ring-1 ring-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>
                      Không có phân loại nào khớp từ khóa — tổng số phân loại hiệu lực
                      của cơ sở vẫn ghi ở nhãn phía trên, không phải rỗng thật.
                    </td>
                  </tr>
                ) : null}
                {filtered.slice(0, RENDER_CAP).map((r) => (
                  <tr key={r.dlCode} className={`border-t border-slate-100 transition hover:bg-teal-50 hover:shadow-[inset_4px_0_0_#059669] ${selectedCode === r.dlCode ? 'bg-emerald-50 shadow-[inset_4px_0_0_#047857]' : 'odd:bg-white even:bg-emerald-50/50'}`}>
                    <td className={tdCls}><span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[13px] font-bold text-emerald-900 ring-1 ring-inset ring-emerald-200">{r.dlCode}</span></td>
                    <td className={`${tdCls} font-semibold text-slate-900`}>{r.dlmc}</td>
                    <td className={`${tdCls} font-mono text-[13px]`}>{r.py}</td>
                    <td className={tdCls}><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold shadow-sm ring-1 ring-inset ${r.mzzybz === '1' ? 'bg-sky-50 text-sky-900 ring-sky-200' : r.mzzybz === '2' ? 'bg-violet-50 text-violet-900 ring-violet-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>{mzzybzLabel(r.mzzybz)}</span></td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums`}><span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-800 ring-1 ring-inset ring-slate-200 tabular-nums">{r.px === null ? '' : r.px}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      {/* dot-2658 (X-21): announcer thường trực + preview landmark. */}
      <p role="status" className="sr-only">
        {selected ? `Đã chọn phân loại ${selected.dlmc} (${selected.dlCode}) — giá trị form hạng mục phí gốc sẽ điền hiện bên dưới bảng.` : ''}
      </p>
      {selected ? (
        <section
          id="agri-fill-preview"
          aria-labelledby="agri-fill-preview-title"
          className="relative overflow-hidden rounded-[24px] border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-5 text-sm text-slate-700 shadow-[0_22px_48px_-24px_rgba(2,44,34,0.55)]"
        >
          <p id="agri-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form hạng mục phí gốc sẽ điền khi chọn phân loại này:
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(agriFill(selected)).map(([k, v]) => (
              <li key={k} className="flex min-w-0 items-center justify-between gap-3 break-words rounded-2xl bg-white/85 px-3.5 py-2.5 shadow-sm ring-1 ring-inset ring-emerald-100"><span className="font-mono text-xs font-bold text-emerald-800">{k}</span><span className="text-right font-bold text-slate-900 tabular-nums">{v}</span></li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
