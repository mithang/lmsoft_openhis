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
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const thCls = 'px-2 py-1.5 text-left font-medium text-slate-600';
const tdCls = 'px-2 py-1.5 align-top text-slate-800';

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
    <section aria-labelledby="agri-select-heading" className="mt-6 space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div>
        <h2 id="agri-select-heading" className="text-base font-semibold text-slate-900">
          Phân loại hiệu lực cho hạng mục phí
        </h2>
        <p className="text-sm text-slate-600">
          Danh mục phân loại BH nông nghiệp đang hiệu lực của cơ sở hiện tại mà
          form hạng mục phí gốc dùng cho ô phân loại BH nông nghiệp, theo thứ tự
          đã khai. Panel chỉ đọc để đối chiếu trước khi nhập; không ghi dữ liệu.
        </p>
        {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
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
      <p id="agri-count" data-testid="agri-count" className="text-sm text-slate-600">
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
        <p role="status" className="text-sm text-slate-600">
          Đang tải danh sách phân loại hiệu lực…
        </p>
      ) : null}
      {rows !== null && rows.length === 0 ? (
        <p data-testid="agri-empty" className="text-sm text-slate-600">
          Cơ sở hiện tại chưa có phân loại BH nông nghiệp nào đang hiệu lực.
        </p>
      ) : null}
      <label htmlFor="agri-select" className="block max-w-md text-sm text-slate-700">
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
          <p data-testid="agri-filtered-count" className="text-sm text-slate-600" aria-live="polite">
            {filtered.length} phân loại khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            .
          </p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Phân loại hiệu lực cho hạng mục phí (cuộn ngang)">
            <table className="min-w-full text-sm">
              <caption className="sr-only">Phân loại hiệu lực cho hạng mục phí</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Mã phân loại</th>
                  <th scope="col" className={thCls}>Tên phân loại</th>
                  <th scope="col" className={thCls}>Mã đầu chữ</th>
                  <th scope="col" className={thCls}>Ngoại trú/nội trú</th>
                  <th scope="col" className={thCls}>Thứ tự</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr className="border-t border-slate-100">
                    <td colSpan={5} className={tdCls}>
                      Không có phân loại nào khớp từ khóa — tổng số phân loại hiệu lực
                      của cơ sở vẫn ghi ở nhãn phía trên, không phải rỗng thật.
                    </td>
                  </tr>
                ) : null}
                {filtered.slice(0, RENDER_CAP).map((r) => (
                  <tr key={r.dlCode} className="border-t border-slate-100">
                    <td className={tdCls}>{r.dlCode}</td>
                    <td className={tdCls}>{r.dlmc}</td>
                    <td className={tdCls}>{r.py}</td>
                    <td className={tdCls}>{mzzybzLabel(r.mzzybz)}</td>
                    <td className={tdCls}>{r.px === null ? '' : r.px}</td>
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
          className="rounded-md bg-slate-50 p-3 text-sm text-slate-700"
        >
          <p id="agri-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form hạng mục phí gốc sẽ điền khi chọn phân loại này:
          </p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {Object.entries(agriFill(selected)).map(([k, v]) => (
              <li key={k}>
                <span className="font-mono text-xs">{k}</span> = {v}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
