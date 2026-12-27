'use client';

import { useEffect, useRef, useState } from 'react';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2735 X-36
import {
  fetchProductUnits,
  filterProductUnits,
  productUnitFill,
  type ProductUnitFetch,
  type ProductUnitRow,
} from './product-unit-select';

/**
 * dot-2410 (A147): panel tra cứu nguồn select đơn vị sản phẩm hiệu
 * lực (zt=1) đúng bindSelect minUnit/unitId Id/name của form sản
 * phẩm gốc. Chọn một đơn vị để xem giá trị sẽ điền; chỉ đọc.
 */

const browserFetch: ProductUnitFetch = (input, init) => fetch(input, init);
const RENDER_CAP = 100;
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const thCls = 'px-2 py-1.5 text-left font-medium text-slate-600';
const tdCls = 'px-2 py-1.5 align-top text-slate-800';

export function ProductUnitSelectClient() {
  const [rows, setRows] = useState<ProductUnitRow[] | null>(null);
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState('');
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

  const filtered = rows ? filterProductUnits(rows, keyword) : [];
  const selected = rows?.find((r) => r.Id === selectedId) ?? null;
  // dot-2917 (review162 X-36): select luôn mounted (disabled khi
  // chưa tải/đang tải/lỗi/rỗng thật/lọc rỗng) — trước đây select
  // chỉ mount khi rows>0 nên driver r161 thấy "options rỗng"
  // không phân biệt chưa bấm Tải với rỗng thật; prompt ghi rõ
  // trạng thái, không prompt chọn giả.
  const selectPrompt = busy
    ? 'Đang tải danh sách…'
    : error
      ? 'Không tải được danh sách — chưa xác định'
      : rows === null
        ? 'Chưa tải danh sách — bấm nút Tải phía trên'
        : rows.length === 0
          ? 'Chưa có đơn vị sản phẩm nào đang hiệu lực (rỗng thật).'
          : filtered.length === 0
            ? 'Không có đơn vị nào khớp từ khóa.'
            : '==Vui lòng chọn==';

  async function load() {
    pendingFocusRef.current = { id: 'product-unit-load-btn', fallbackId: 'product-unit-results' };
    const token = ++requestRef.current;
    setBusy(true);
    setError('');
    // dot-2673 (review124 X-36): xóa rows/selection cũ khi tải
    // lại để bảng + nhãn đếm + preview lần trước không hiện
    // suốt lúc tải (lỗi tải đã xóa rows như cũ).
    setRows(null);
    setSelectedId('');
    try {
      const data = await fetchProductUnits(browserFetch);
      if (requestRef.current === token) {
        setRows(data);
        setSelectedId('');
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
    <section aria-labelledby="product-unit-select-heading" className="mt-6 space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div>
        <h2 id="product-unit-select-heading" className="text-base font-semibold text-slate-900">
          Đơn vị hiệu lực cho chọn sản phẩm
        </h2>
        <p className="text-sm text-slate-600">
          Danh sách đơn vị đang hiệu lực mà form sản phẩm gốc dùng cho ô đơn vị
          nhỏ nhất và đơn vị sản phẩm. Panel chỉ đọc để đối chiếu trước khi nhập;
          không ghi dữ liệu.
        </p>
        {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" id="product-unit-load-btn" aria-controls="product-unit-results" className={btnCls} disabled={busy} onClick={load}>
          {busy ? 'Đang tải…' : 'Tải danh sách đơn vị hiệu lực'}
        </button>
        <input
          id="product-unit-keyword"
          data-testid="product-unit-keyword"
          className={`${inputCls} max-w-md flex-1`}
          value={keyword}
          // dot-2913 (review161 X-36): đổi từ khóa xóa selection —
          // preview/announcer không hiện dòng ngoài scope lọc.
          onChange={(e) => {
            setKeyword(e.target.value);
            setSelectedId('');
          }}
          placeholder="Tìm theo tên/mã/ghi chú"
          aria-label="Tìm đơn vị sản phẩm"
        />
      </div>
      {/* dot-2811 (review146 X-21): vùng kết quả luôn mounted
          để aria-controls của nút Tải luôn có đích + fallback
          focus khi nút gốc không dùng được. */}
      <div id="product-unit-results" tabIndex={-1} role="region" aria-label="Kết quả đơn vị hiệu lực cho chọn sản phẩm" className="space-y-3">
      {/* dot-2735 (review134 X-36): nhãn đếm 3 trạng thái bền vững
          phía trên branch loading/rỗng/bảng — idle chưa tải ghi rõ
          chưa xác định, loading/lỗi chưa xác định
          (pagedCountStateLabel showPage:false), loaded "Tổng N
          đơn vị sản phẩm hiệu lực" (rỗng thật Tổng 0). Không aria-live: loading
          role=status + lỗi role=alert + nhãn khớp hiện hữu đã
          announce, tránh đọc trùng. */}
      <p data-testid="product-unit-count" className="text-sm text-slate-600">
        {rows === null && !busy && !error
          ? 'Chưa tải danh sách — chưa xác định tổng số đơn vị sản phẩm hiệu lực'
          : pagedCountStateLabel({
              loading: busy,
              error,
              total: rows !== null ? rows.length : null,
              unit: 'đơn vị sản phẩm hiệu lực',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>
      {busy ? (
        <p role="status" className="text-sm text-slate-600">
          Đang tải danh sách đơn vị hiệu lực…
        </p>
      ) : null}
      {rows !== null && rows.length === 0 ? (
        <p data-testid="product-unit-empty" className="text-sm text-slate-600">
          Chưa có đơn vị sản phẩm nào đang hiệu lực.
        </p>
      ) : null}
      <label className="block max-w-md text-sm text-slate-700">
        Chọn đơn vị
        <select
          id="product-unit-select"
          data-testid="product-unit-select"
          className={`${inputCls} mt-1`}
          value={selectedId}
          // dot-2658 (X-21): select controls preview bên dưới.
          aria-controls={selected ? 'product-unit-fill-preview' : undefined}
          onChange={(e) => setSelectedId(e.target.value)}
          disabled={busy || rows === null || filtered.length === 0}
        >
          <option value="">{selectPrompt}</option>
          {filtered.slice(0, RENDER_CAP).map((r) => (
            <option key={r.Id} value={r.Id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {rows !== null && rows.length > 0 ? (
        <>
          <p data-testid="product-unit-filtered-count" className="text-sm text-slate-600" aria-live="polite">
            {filtered.length} đơn vị khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            .
          </p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Đơn vị hiệu lực cho chọn sản phẩm (cuộn ngang)">
            <table className="min-w-full text-sm">
              <caption className="sr-only">Đơn vị hiệu lực cho chọn sản phẩm</caption>
              <thead>
                <tr>
                  <th scope="col" className={thCls}>Tên đơn vị</th>
                  <th scope="col" className={thCls}>Mã đơn vị</th>
                  <th scope="col" className={thCls}>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, RENDER_CAP).map((r) => (
                  <tr key={r.Id} className="border-t border-slate-100">
                    <td className={tdCls}>{r.name}</td>
                    <td className={tdCls}>{r.Id}</td>
                    <td className={tdCls}>{r.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      {/* dot-2658 (X-21): announcer thường trực + preview landmark. */}
      <p role="status" className="sr-only">
        {selected ? `Đã chọn đơn vị ${selected.name} — giá trị form sản phẩm gốc sẽ điền hiện bên dưới bảng.` : ''}
      </p>
      {selected ? (
        <section
          id="product-unit-fill-preview"
          aria-labelledby="product-unit-fill-preview-title"
          className="rounded-md bg-slate-50 p-3 text-sm text-slate-700"
        >
          <p id="product-unit-fill-preview-title" className="font-medium text-slate-900">
            Giá trị form sản phẩm gốc sẽ điền khi chọn đơn vị này:
          </p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {Object.entries(productUnitFill(selected)).map(([k, v]) => (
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
