'use client';

import { useEffect, useRef, useState } from 'react';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2735 X-36
import {
  fetchWardHeads,
  filterWardHeads,
  wardHeadFill,
  wardHeadRole,
  WARD_HEAD_ROLES,
  type WardHeadFetch,
  type WardHeadRow,
} from './ward-head-select';

/**
 * dot-2410 (A357): panel tra cứu nhân viên phụ trách khu bệnh đúng
 * floating selector form khu bệnh gốc (trưởng khoa / y tá trưởng /
 * trưởng kỹ thuật viên phục hồi chức năng), cột Họ tên / Mã nhân
 * viên / Chức danh. Chọn một dòng để xem mã sẽ điền vào form khu
 * bệnh; chỉ đọc, không tự ghi.
 */

const browserFetch: WardHeadFetch = (input, init) => fetch(input, init);
const RENDER_CAP = 100;
// dot-3305 premium thanh toán: ô nhập/nút/bảng nâng cấp trình bày
// (bo góc lớn, vòng focus rõ, nút gradient, đầu bảng đậm) — giữ
// nguyên id, handler, form-binding và dữ liệu thật bên dưới.
const inputCls =
  'min-h-[48px] w-full min-w-0 rounded-2xl border border-slate-300 bg-white/95 px-3.5 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 hover:border-teal-400 focus:border-teal-600 focus:outline-none focus:ring-4 focus:ring-teal-600/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15';
const btnCls =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-teal-800 to-cyan-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none';
const thCls = 'bg-gradient-to-r from-teal-900 to-cyan-800 px-3 py-3 text-left text-[13px] font-bold uppercase tracking-wide text-white first:rounded-tl-2xl last:rounded-tr-2xl';
const tdCls = 'px-3 py-2.5 align-top text-slate-800';

export function WardHeadSelectClient() {
  const [xz, setXz] = useState(1);
  const [loadedXz, setLoadedXz] = useState<number | null>(null);
  const [rows, setRows] = useState<WardHeadRow[] | null>(null);
  const [keyword, setKeyword] = useState('');
  const [selectedGh, setSelectedGh] = useState('');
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

  const filtered = rows ? filterWardHeads(rows, keyword) : [];
  const selected = rows?.find((r) => r.gh === selectedGh) ?? null;
  const role = wardHeadRole(xz);

  async function load() {
    pendingFocusRef.current = { id: 'ward-head-load-btn', fallbackId: 'ward-head-results' };
    const token = ++requestRef.current;
    const askedXz = xz;
    setBusy(true);
    setError('');
    // dot-2673 (review124 X-36): xóa rows/loadedXz/selection cũ
    // khi tải lại để bảng + nhãn đếm + preview vai trước không
    // hiện suốt lúc tải (lỗi tải đã xóa như cũ).
    setRows(null);
    setLoadedXz(null);
    setSelectedGh('');
    try {
      const data = await fetchWardHeads(browserFetch, askedXz);
      if (requestRef.current === token) {
        setRows(data);
        setLoadedXz(askedXz);
        setSelectedGh('');
      }
    } catch (e) {
      if (requestRef.current === token) {
        setRows(null);
        setLoadedXz(null);
        setError(e instanceof Error && e.message ? e.message : 'Không gọi được API gốc');
      }
    } finally {
      if (requestRef.current === token) setBusy(false);
    }
  }

  return (
    <section aria-labelledby="ward-head-select-heading" className="his-surface relative mt-6 space-y-4 overflow-hidden rounded-3xl border-teal-100 bg-gradient-to-br from-white via-white to-teal-50/70 p-5 shadow-[0_20px_45px_-24px_rgba(4,47,46,0.45)] sm:p-6">
      <div>
        <h2 id="ward-head-select-heading" className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-800 to-cyan-700 text-white shadow-lg shadow-teal-900/25 ring-1 ring-white/40"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg></span>
          Nhân viên phụ trách khu bệnh
        </h2>
        <p className="text-sm text-slate-600">
          Danh sách nhân viên đang hiệu lực theo vai mà form khu bệnh gốc dùng để
          chọn trưởng khoa, y tá trưởng và trưởng kỹ thuật viên phục hồi chức
          năng. Panel chỉ đọc để đối chiếu mã trước khi nhập vào form khu bệnh;
          không tự ghi dữ liệu.
        </p>
        {error ? <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"><svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg><span>{error}</span></p> : null}
      </div>
      {/* dot-3305: thẻ KPI từ dữ liệu thật đã tải (tổng nhân viên,
          đang hiển thị sau lọc, vai đang tra cứu, đã chọn hay chưa);
          chưa tải thì hiện dấu gạch, không bịa số. */}
      <ul data-testid="ward-head-kpi" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số nhân viên phụ trách khu bệnh">
        {[
          { value: rows === null ? '—' : String(rows.length), label: 'Nhân viên hiệu lực đã tải', card: 'from-teal-800 via-teal-700 to-cyan-700 shadow-teal-900/40' },
          { value: rows === null ? '—' : String(filtered.length), label: 'Đang hiển thị sau khi lọc từ khóa', card: 'from-cyan-800 via-sky-700 to-blue-700 shadow-sky-900/40' },
          { value: role?.label ?? '—', label: 'Vai phụ trách đang tra cứu', card: 'from-indigo-800 via-indigo-700 to-violet-700 shadow-indigo-900/40' },
          { value: selected ? selected.Name : 'Chưa chọn', label: 'Nhân viên đang chọn để đối chiếu mã', card: 'from-emerald-800 via-teal-700 to-cyan-700 shadow-emerald-900/40' },
        ].map((k) => (
          <li key={k.label} className={`his-kpi relative min-w-0 overflow-hidden rounded-2xl border-0 bg-gradient-to-br p-4 pt-5 text-white shadow-[0_18px_36px_-16px] ring-1 ring-white/20 transition duration-300 hover:-translate-y-1 ${k.card}`}>
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-9 h-24 w-24 rounded-full border-[12px] border-white/10" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10" />
            <p className="relative break-words text-xl font-extrabold leading-snug tracking-tight tabular-nums">{k.value}</p>
            <p className="relative mt-1 text-[13px] leading-snug text-white/90">{k.label}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <label className="text-sm font-semibold text-slate-800">
          Vai phụ trách
          <select
            id="ward-head-role-select"
            data-testid="ward-head-role-select"
            className={`${inputCls} mt-1`}
            value={xz}
            onChange={(e) => setXz(Number(e.target.value))}
          >
            {WARD_HEAD_ROLES.map((r) => (
              <option key={r.xz} value={r.xz}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          id="ward-head-load-btn"
          aria-controls="ward-head-results"
          className={`${btnCls} self-end`}
          disabled={busy}
          onClick={load}
        >
          {busy ? 'Đang tải…' : `Tải danh sách ${role.label.toLowerCase()}`}
        </button>
        <input
          id="ward-head-keyword"
          data-testid="ward-head-keyword"
          className={`${inputCls} max-w-md flex-1 self-end`}
          value={keyword}
          // dot-2913 (review161 X-36): đổi từ khóa xóa selection —
          // preview/announcer không hiện dòng ngoài scope lọc.
          onChange={(e) => {
            setKeyword(e.target.value);
            setSelectedGh('');
          }}
          placeholder="Tìm theo họ tên/mã nhân viên"
          aria-label="Tìm nhân viên phụ trách khu bệnh"
        />
      </div>
      {/* dot-2811 (review146 X-21): vùng kết quả luôn mounted
          để aria-controls của nút Tải luôn có đích + fallback
          focus khi nút gốc không dùng được. */}
      <div id="ward-head-results" tabIndex={-1} role="region" aria-label="Kết quả nhân viên phụ trách khu bệnh" className="space-y-3">
      {/* dot-2735 (review134 X-36): nhãn đếm 3 trạng thái bền vững
          phía trên branch loading/rỗng/bảng — idle chưa tải ghi rõ
          chưa xác định, loading/lỗi chưa xác định
          (pagedCountStateLabel showPage:false), loaded "Tổng N
          nhân viên phụ trách khu bệnh hiệu lực" (rỗng thật Tổng 0). Không aria-live: loading
          role=status + lỗi role=alert + nhãn khớp hiện hữu đã
          announce, tránh đọc trùng. */}
      <p data-testid="ward-head-count" className="inline-flex max-w-full flex-wrap items-center rounded-full bg-teal-50 px-3.5 py-1.5 text-sm font-semibold text-teal-900 ring-1 ring-inset ring-teal-200 tabular-nums">
        {rows === null && !busy && !error
          ? 'Chưa tải danh sách — chưa xác định tổng số nhân viên phụ trách khu bệnh hiệu lực'
          : rows !== null && loadedXz !== null && xz !== loadedXz && !busy && !error
            ? // dot-2913 (review161 X-36): đổi select vai mà chưa
              // bấm Tải — số/bảng vẫn của vai cũ, ghi chưa xác định
              // vai đang chọn, số cũ chỉ kèm nhãn vai đã tải.
              `Chưa tải vai ${role.label} đang chọn — chưa xác định tổng số nhân viên vai này (đang hiện Tổng ${rows.length} nhân viên phụ trách khu bệnh hiệu lực — vai ${wardHeadRole(loadedXz).label}; bấm Tải để cập nhật)`
            : pagedCountStateLabel({
                loading: busy,
                error,
                total: rows !== null && loadedXz !== null ? rows.length : null,
                // dot-2913: hậu tố vai đã tải (loadedXz) gắn scope.
                unit:
                  loadedXz !== null
                    ? `nhân viên phụ trách khu bệnh hiệu lực — vai ${wardHeadRole(loadedXz).label}`
                    : 'nhân viên phụ trách khu bệnh hiệu lực',
                page: 1,
                totalPages: null,
                showPage: false,
              })}
      </p>
      {busy ? (
        <p role="status" className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1.5 text-sm font-medium text-teal-900 ring-1 ring-inset ring-teal-200"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 animate-spin text-teal-700" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.2-8.56" /></svg>Đang tải danh sách nhân viên phụ trách khu bệnh…</p>
      ) : null}
      {rows !== null && loadedXz !== null && rows.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-teal-200 bg-teal-50/50 px-4 py-8 text-center"><p className="text-sm font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-2 h-8 w-8 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>Cơ sở hiện tại chưa có nhân viên vai {wardHeadRole(loadedXz).label} đang hiệu lực.</p></div>
      ) : null}
      {rows !== null && loadedXz !== null && rows.length > 0 ? (
        <>
          <p data-testid="ward-head-filtered-count" className="inline-flex max-w-full flex-wrap items-center rounded-full bg-cyan-50 px-3.5 py-1.5 text-sm font-semibold text-cyan-900 ring-1 ring-inset ring-cyan-200 tabular-nums" aria-live="polite">
            {filtered.length} nhân viên vai {wardHeadRole(loadedXz).label} khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            . Chọn một dòng để xem mã sẽ điền.
          </p>
          {filtered.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center"><p className="text-sm font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-2 h-8 w-8 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>Không có nhân viên nào khớp từ khóa.</p></div>
          ) : null}
          <div className="overflow-x-auto rounded-2xl border border-teal-100 shadow-sm" tabIndex={0} role="region" aria-label="Bảng Nhân viên phụ trách khu bệnh (cuộn ngang)">
            <table className="min-w-full text-sm">
              <caption className="sr-only">Nhân viên phụ trách khu bệnh</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Họ tên</th>
                  <th scope="col" className={thCls}>Mã nhân viên</th>
                  <th scope="col" className={thCls}>Chức danh</th>
                  <th scope="col" className={thCls}>Chọn</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, RENDER_CAP).map((r) => (
                  <tr key={r.gh} className={`border-t border-slate-100 transition hover:bg-cyan-50 ${selectedGh === r.gh ? 'bg-teal-50 shadow-[inset_4px_0_0_#0f766e]' : 'odd:bg-white even:bg-teal-50/50'}`}>
                    <td className={`${tdCls} font-semibold text-slate-900`}>{r.Name}</td>
                    <td className={tdCls}><span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[13px] font-bold text-teal-900 ring-1 ring-inset ring-teal-200">{r.gh}</span></td>
                    <td className={tdCls}>{r.zc ? <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[13px] font-semibold text-indigo-900 ring-1 ring-inset ring-indigo-200">{r.zc}</span> : r.zc}</td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-teal-50 px-3 py-1.5 font-semibold text-teal-800 ring-1 ring-inset ring-teal-200 transition hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                        aria-label={`Chọn nhân viên ${r.Name} (${r.gh})`}
                        // dot-2658 (X-21): dòng đang chọn là toggle
                        // pressed + controls tới preview giá trị điền.
                        aria-pressed={selectedGh === r.gh}
                        aria-controls={selectedGh === r.gh ? 'ward-head-fill-preview' : undefined}
                        onClick={() => setSelectedGh(r.gh)}
                      >
                        Chọn
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      {/* dot-2658 (X-21): announcer thường trực báo preview hiện
          bên dưới bảng khi chọn dòng (focus vẫn ở nút Chọn). */}
      <p role="status" className="sr-only">
        {selected && loadedXz !== null
          ? `Đã chọn nhân viên ${selected.Name} (${selected.gh}) — giá trị form khu bệnh sẽ điền hiện bên dưới bảng.`
          : ''}
      </p>
      {selected && loadedXz !== null ? (
        <section
          id="ward-head-fill-preview"
          aria-labelledby="ward-head-fill-preview-title"
          className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-cyan-50 p-5 text-sm text-slate-700 shadow-[0_18px_40px_-20px_rgba(4,47,46,0.5)]"
        >
          <p id="ward-head-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form khu bệnh gốc sẽ điền khi chọn {selected.Name}:
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(wardHeadFill(selected, loadedXz)).map(([k, v]) => (
              <li key={k} className="min-w-0 break-words rounded-2xl bg-white/80 px-3.5 py-2.5 ring-1 ring-inset ring-teal-100"><span className="font-mono text-xs font-bold text-teal-800">{k}</span> = <span className="font-semibold text-slate-900">{v}</span></li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
