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
// Mẫu 3 (S5): ô nhập/nút/bảng trắng nghiêm túc một màu xanh
// biển đậm, bo góc nhỏ, vòng focus rõ — giữ
// nguyên id, handler, form-binding và dữ liệu thật bên dưới.
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition placeholder:text-slate-600 hover:border-slate-400 focus:border-[#003087] focus:outline-none focus:ring-2 focus:ring-[#003087]/20 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/20';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#003087] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00215C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 disabled:opacity-50';
const thCls = 'sticky top-0 z-10 bg-[#003087] px-3 py-3 text-left text-[13px] font-bold uppercase tracking-wide text-white';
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
    <section aria-labelledby="agri-select-heading" className="mt-6 w-full max-w-none space-y-4 rounded-lg border border-slate-200 bg-white p-4 sm:p-6">
      <div>
        <h2 id="agri-select-heading" className="text-lg font-bold tracking-tight text-slate-900">Phân loại hiệu lực cho hạng mục phí</h2>
        <p className="text-sm text-slate-600">
          Danh mục phân loại BH nông nghiệp đang hiệu lực của cơ sở hiện tại mà
          form hạng mục phí gốc dùng cho ô phân loại BH nông nghiệp, theo thứ tự
          đã khai. Panel chỉ đọc để đối chiếu trước khi nhập; không ghi dữ liệu.
        </p>
      </div>
      {/* dot-3305: thẻ KPI từ dữ liệu thật đã tải (tổng phân loại
          hiệu lực, đang hiển thị sau lọc, ngoại trú/nội trú trong
          danh sách, đã chọn hay chưa); chưa tải hiện dấu gạch. */}
      <ul data-testid="agri-kpi" className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số phân loại bảo hiểm nông nghiệp">
        {[
          { value: rows === null ? '—' : String(rows.length), label: 'Phân loại đang hiệu lực đã tải' },
          { value: rows === null ? '—' : String(filtered.length), label: 'Đang hiển thị sau khi lọc từ khóa' },
          { value: rows === null ? '—' : `${rows.filter((r) => r.mzzybz === '1').length} ngoại trú · ${rows.filter((r) => r.mzzybz === '2').length} nội trú`, label: 'Cờ ngoại trú/nội trú trong danh sách đã tải' },
          { value: selected ? selected.dlmc : 'Chưa chọn', label: 'Phân loại đang chọn để đối chiếu mã' },
        ].map((k, ki) => (
          <li key={k.label} className={`min-w-0 rounded-lg border border-slate-200 bg-white p-4`}>
            <span aria-hidden="true" className="inline-flex h-6 min-w-[30px] items-center justify-center rounded bg-slate-100 px-1.5 text-[11px] font-bold tracking-wider text-[#003087] tabular-nums">{String(ki + 1).padStart(2, '0')}</span>
            <p className="mt-2 break-words text-[22px] font-bold leading-snug tracking-tight text-[#003087] tabular-nums">{k.value}</p>
            <p className="mt-1.5 border-t border-slate-200 pt-1.5 text-[13px] leading-snug text-slate-600">{k.label}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <button type="button" id="agri-load-btn" aria-controls="agri-results" className={btnCls} disabled={busy} onClick={load}>
          {busy ? 'Đang tải…' : 'Tải danh sách phân loại hiệu lực'}
        </button>
        <input
          id="agri-keyword"
          data-testid="agri-keyword"
          className={`${inputCls} flex-1`}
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
      <p id="agri-count" data-testid="agri-count" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 break-words rounded-md bg-[#003087] px-4 py-2 text-sm font-bold text-white tabular-nums">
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
        <p role="status" className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800">Đang tải danh sách phân loại hiệu lực…</p>
      ) : null}
      {rows !== null && rows.length === 0 ? (
        <div className="w-full rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center"><p data-testid="agri-empty" className="text-sm font-medium text-slate-700">Cơ sở hiện tại chưa có phân loại BH nông nghiệp nào đang hiệu lực.</p></div>
      ) : null}
      <label htmlFor="agri-select" className="block text-sm font-semibold text-slate-800">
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
          <p data-testid="agri-filtered-count" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 break-words rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-800 tabular-nums" aria-live="polite">
            {filtered.length} phân loại khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            .
          </p>
          <div className="w-full max-h-[72vh] overflow-auto rounded-lg border border-slate-200 bg-white" tabIndex={0} role="region" aria-label="Bảng Phân loại hiệu lực cho hạng mục phí (cuộn ngang)">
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
                    <td colSpan={5} className={`${tdCls} bg-slate-50/70 py-10 text-center font-medium text-slate-700`}><svg aria-hidden="true" viewBox="0 0 24 24" className="mb-3 inline-block h-10 w-10 text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>
                      Không có phân loại nào khớp từ khóa — tổng số phân loại hiệu lực
                      của cơ sở vẫn ghi ở nhãn phía trên, không phải rỗng thật.
                    </td>
                  </tr>
                ) : null}
                {filtered.slice(0, RENDER_CAP).map((r) => (
                  <tr key={r.dlCode} className={`border-t border-slate-100 transition hover:bg-slate-50 ${selectedCode === r.dlCode ? 'bg-slate-100' : 'odd:bg-white even:bg-slate-50/50'}`}>
                    <td className={tdCls}><span className="inline-flex min-w-[44px] items-center justify-center rounded bg-slate-50 px-2.5 py-0.5 font-mono text-[13px] font-bold text-[#003087] ring-1 ring-inset ring-slate-200">{r.dlCode}</span></td>
                    <td className={`${tdCls} font-semibold text-slate-900`}>{r.dlmc}</td>
                    <td className={`${tdCls} font-mono text-[13px]`}>{r.py}</td>
                    <td className={tdCls}><span className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[13px] font-bold ring-1 ring-inset ${r.mzzybz === '1' ? 'bg-slate-50 text-[#003087] ring-slate-200' : r.mzzybz === '2' ? 'bg-slate-50 text-[#003087] ring-slate-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>{mzzybzLabel(r.mzzybz)}</span></td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums`}><span className="inline-flex min-w-[44px] items-center justify-center rounded bg-slate-100 px-2.5 py-1 font-bold text-slate-800 ring-1 ring-inset ring-slate-200 tabular-nums">{r.px === null ? '' : r.px}</span></td>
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
          className="w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 sm:p-5"
        >
          <p id="agri-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form hạng mục phí gốc sẽ điền khi chọn phân loại này:
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(agriFill(selected)).map(([k, v]) => (
              <li key={k} className="flex min-w-0 items-center justify-between gap-3 break-words rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5"><span className="font-mono text-xs font-bold text-[#003087]">{k}</span><span className="min-w-0 break-words text-right font-bold text-slate-900 tabular-nums">{v}</span></li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
