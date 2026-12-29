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
  'min-h-[48px] w-full min-w-0 rounded-2xl border border-slate-300 bg-white/95 px-3.5 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 hover:border-[#5FA8CF] focus:border-[#0A5C8C] focus:outline-none focus:ring-4 focus:ring-[#0A5C8C]/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15';
const btnCls =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#073B5C] to-[#0A4D73] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#062F49]/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none';
const thCls = 'sticky top-0 z-10 bg-gradient-to-r from-[#04263B] via-[#062F49] to-[#073B5C] px-3 py-3.5 text-left text-[13px] font-bold uppercase tracking-wider text-white shadow-[inset_0_-2px_0_rgba(156,198,222,0.55)] first:rounded-tl-2xl last:rounded-tr-2xl sm:first:rounded-tl-[20px] sm:last:rounded-tr-[20px]';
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
    <section aria-labelledby="ward-head-select-heading" className="his-surface relative mt-6 space-y-4 overflow-hidden rounded-3xl border-[#E3F0F7] sm:rounded-[28px] bg-gradient-to-br from-white via-white to-[#F4F9FC]/70 p-5 shadow-[0_28px_60px_-28px_rgba(4,38,59,0.55)] ring-1 ring-[#062F49]/5 sm:p-6">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#073B5C] via-[#0A5C8C] to-[#1283C3]" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border-[16px] border-[#E3F0F7]/60" />
      <div>
        <h2 id="ward-head-select-heading" className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#073B5C] to-[#0A4D73] text-white shadow-lg shadow-[#062F49]/25 ring-1 ring-white/40"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg></span>
          Nhân viên phụ trách khu bệnh
        </h2>
        <p className="text-sm text-slate-600">
          Danh sách nhân viên đang hiệu lực theo vai mà form khu bệnh gốc dùng để
          chọn trưởng khoa, y tá trưởng và trưởng kỹ thuật viên phục hồi chức
          năng. Panel chỉ đọc để đối chiếu mã trước khi nhập vào form khu bệnh;
          không tự ghi dữ liệu.
        </p>
        {error ? <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-gradient-to-r from-red-50 to-white px-4 py-3 text-sm font-medium text-red-800 shadow-[0_14px_30px_-18px_rgba(185,28,28,0.55)]"><svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg><span>{error}</span></p> : null}
      </div>
      {/* dot-3305: thẻ KPI từ dữ liệu thật đã tải (tổng nhân viên,
          đang hiển thị sau lọc, vai đang tra cứu, đã chọn hay chưa);
          chưa tải thì hiện dấu gạch, không bịa số. */}
      <ul data-testid="ward-head-kpi" className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số nhân viên phụ trách khu bệnh">
        {[
          { value: rows === null ? '—' : String(rows.length), label: 'Nhân viên hiệu lực đã tải', card: 'from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] shadow-[#062F49]/40' },
          { value: rows === null ? '—' : String(filtered.length), label: 'Đang hiển thị sau khi lọc từ khóa', card: 'from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] shadow-[#062F49]/40' },
          { value: role?.label ?? '—', label: 'Vai phụ trách đang tra cứu', card: 'from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] shadow-[#062F49]/40' },
          { value: selected ? selected.Name : 'Chưa chọn', label: 'Nhân viên đang chọn để đối chiếu mã', card: 'from-[#073B5C] via-[#0A4D73] to-[#0A5C8C] shadow-[#062F49]/40' },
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
      <div className="flex flex-wrap gap-3 rounded-[22px] border border-[#E3F0F7] bg-white/70 p-4 shadow-[inset_0_1px_0_#fff,0_18px_38px_-26px_rgba(4,38,59,0.5)] backdrop-blur">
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
      <p data-testid="ward-head-count" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 rounded-full bg-gradient-to-r from-[#073B5C] to-[#0A4D73] px-4 py-2 text-sm font-bold text-white shadow-lg shadow-[#062F49]/25 ring-1 ring-inset ring-white/30 tabular-nums">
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
        <p role="status" className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-[#F4F9FC] to-[#E3F0F7] px-4 py-2 text-sm font-semibold text-[#062F49] shadow-sm ring-1 ring-inset ring-[#C7DFEE]"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 animate-spin text-[#0A4D73]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.2-8.56" /></svg>Đang tải danh sách nhân viên phụ trách khu bệnh…</p>
      ) : null}
      {rows !== null && loadedXz !== null && rows.length === 0 ? (
        <div className="rounded-[24px] border-2 border-dashed border-[#C7DFEE] bg-gradient-to-br from-[#F4F9FC]/80 via-white to-[#F4F9FC]/60 px-4 py-10 text-center shadow-inner"><p className="text-sm font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-3 h-12 w-12 rounded-full bg-white p-3 text-slate-500 shadow-md ring-1 ring-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>Cơ sở hiện tại chưa có nhân viên vai {wardHeadRole(loadedXz).label} đang hiệu lực.</p></div>
      ) : null}
      {rows !== null && loadedXz !== null && rows.length > 0 ? (
        <>
          <p data-testid="ward-head-filtered-count" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 rounded-full bg-gradient-to-r from-[#F4F9FC] to-[#E3F0F7] px-4 py-2 text-sm font-bold text-[#062F49] shadow-sm ring-1 ring-inset ring-[#C7DFEE] tabular-nums" aria-live="polite">
            {filtered.length} nhân viên vai {wardHeadRole(loadedXz).label} khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            . Chọn một dòng để xem mã sẽ điền.
          </p>
          {filtered.length === 0 ? (
            <div className="rounded-[24px] border-2 border-dashed border-slate-200 bg-gradient-to-br from-slate-50 via-white to-[#F4F9FC]/50 px-4 py-10 text-center shadow-inner"><p className="text-sm font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-3 h-12 w-12 rounded-full bg-white p-3 text-slate-500 shadow-md ring-1 ring-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>Không có nhân viên nào khớp từ khóa.</p></div>
          ) : null}
          <div className="max-h-[72vh] overflow-auto rounded-[20px] border border-[#C7DFEE]/80 shadow-[0_22px_48px_-28px_rgba(4,38,59,0.55)] ring-1 ring-[#062F49]/5" tabIndex={0} role="region" aria-label="Bảng Nhân viên phụ trách khu bệnh (cuộn ngang)">
            <table className="min-w-[640px] w-full text-sm">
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
                  <tr key={r.gh} className={`border-t border-slate-100 transition hover:bg-[#F4F9FC] hover:shadow-[inset_4px_0_0_#0A5C8C] ${selectedGh === r.gh ? 'bg-[#F4F9FC] shadow-[inset_4px_0_0_#0A4D73]' : 'odd:bg-white even:bg-[#F4F9FC]/50'}`}>
                    <td className={`${tdCls} font-semibold text-slate-900`}>{r.Name}</td>
                    <td className={tdCls}><span className="inline-flex min-w-[44px] items-center justify-center rounded-full bg-[#F4F9FC] px-2.5 py-0.5 font-mono text-[13px] font-bold text-[#062F49] ring-1 ring-inset ring-[#C7DFEE]">{r.gh}</span></td>
                    <td className={tdCls}>{r.zc ? <span className="inline-flex items-center rounded-full bg-[#F4F9FC] px-2.5 py-0.5 text-[13px] font-semibold text-[#062F49] ring-1 ring-inset ring-[#C7DFEE]">{r.zc}</span> : r.zc}</td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold ring-1 ring-inset transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] ${selectedGh === r.gh ? 'bg-gradient-to-r from-[#073B5C] to-[#0A4D73] text-white shadow-lg shadow-[#062F49]/25 ring-white/30' : 'bg-[#F4F9FC] text-[#073B5C] ring-[#C7DFEE] hover:bg-[#E3F0F7]'}`}
                        aria-label={`Chọn nhân viên ${r.Name} (${r.gh})`}
                        // dot-2658 (X-21): dòng đang chọn là toggle
                        // pressed + controls tới preview giá trị điền.
                        aria-pressed={selectedGh === r.gh}
                        aria-controls={selectedGh === r.gh ? 'ward-head-fill-preview' : undefined}
                        onClick={() => setSelectedGh(r.gh)}
                      >
                        {selectedGh === r.gh ? (
                          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                        ) : null}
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
          className="relative overflow-hidden rounded-[24px] border border-[#C7DFEE] bg-gradient-to-br from-[#F4F9FC] via-white to-[#F4F9FC] p-5 text-sm text-slate-700 shadow-[0_22px_48px_-24px_rgba(4,38,59,0.55)]"
        >
          <p id="ward-head-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form khu bệnh gốc sẽ điền khi chọn {selected.Name}:
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(wardHeadFill(selected, loadedXz)).map(([k, v]) => (
              <li key={k} className="flex min-w-0 items-center justify-between gap-3 break-words rounded-2xl bg-white/85 px-3.5 py-2.5 shadow-sm ring-1 ring-inset ring-[#E3F0F7]"><span className="font-mono text-xs font-bold text-[#073B5C]">{k}</span><span className="text-right font-bold text-slate-900 tabular-nums">{v}</span></li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
