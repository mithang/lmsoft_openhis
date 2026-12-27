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
const inputCls =
  'min-h-[40px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900';
const btnCls =
  'inline-flex min-h-[36px] items-center rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const thCls = 'px-2 py-1.5 text-left font-medium text-slate-600';
const tdCls = 'px-2 py-1.5 align-top text-slate-800';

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
    <section aria-labelledby="ward-head-select-heading" className="mt-6 space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div>
        <h2 id="ward-head-select-heading" className="text-base font-semibold text-slate-900">
          Nhân viên phụ trách khu bệnh
        </h2>
        <p className="text-sm text-slate-600">
          Danh sách nhân viên đang hiệu lực theo vai mà form khu bệnh gốc dùng để
          chọn trưởng khoa, y tá trưởng và trưởng kỹ thuật viên phục hồi chức
          năng. Panel chỉ đọc để đối chiếu mã trước khi nhập vào form khu bệnh;
          không tự ghi dữ liệu.
        </p>
        {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="text-sm text-slate-700">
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
      <p data-testid="ward-head-count" className="text-sm text-slate-600">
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
        <p role="status" className="text-sm text-slate-600">
          Đang tải danh sách nhân viên phụ trách khu bệnh…
        </p>
      ) : null}
      {rows !== null && loadedXz !== null && rows.length === 0 ? (
        <p className="text-sm text-slate-600">
          Cơ sở hiện tại chưa có nhân viên vai {wardHeadRole(loadedXz).label} đang
          hiệu lực.
        </p>
      ) : null}
      {rows !== null && loadedXz !== null && rows.length > 0 ? (
        <>
          <p data-testid="ward-head-filtered-count" className="text-sm text-slate-600" aria-live="polite">
            {filtered.length} nhân viên vai {wardHeadRole(loadedXz).label} khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            . Chọn một dòng để xem mã sẽ điền.
          </p>
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-600">
              Không có nhân viên nào khớp từ khóa.
            </p>
          ) : null}
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Nhân viên phụ trách khu bệnh (cuộn ngang)">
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
                  <tr key={r.gh} className="border-t border-slate-100">
                    <td className={tdCls}>{r.Name}</td>
                    <td className={tdCls}>{r.gh}</td>
                    <td className={tdCls}>{r.zc}</td>
                    <td className={tdCls}>
                      <button
                        type="button"
                        className="text-teal-700 underline"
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
          className="rounded-md bg-slate-50 p-3 text-sm text-slate-700"
        >
          <p id="ward-head-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form khu bệnh gốc sẽ điền khi chọn {selected.Name}:
          </p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {Object.entries(wardHeadFill(selected, loadedXz)).map(([k, v]) => (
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
