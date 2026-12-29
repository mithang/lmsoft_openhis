'use client';

import {
  PremiumKpiStrip,
  PremiumStateIcon,
} from '@/components/premium-he-thong';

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
// dot-3307 premium phụ: chỉ nâng trình bày panel đối chiếu (thẻ
// bo góc lớn, bóng mềm, focus ring xanh biển, bảng zebra/hover, dòng
// đang chọn tô sáng, trạng thái rỗng his-state) — id/testid/aria,
// logic tải/lọc/chọn và nội dung giữ nguyên.
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#0A5C8C] focus:ring-2 focus:ring-[#0A5C8C]/30';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-xl bg-gradient-to-b from-[#0A4D73] to-[#073B5C] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#073B5C] hover:to-[#062F49] disabled:opacity-50';
const thCls = 'px-3 py-2.5 text-left text-[13px] font-bold uppercase tracking-wide text-[#062F49]';
const tdCls = 'px-3 py-2.5 align-top text-slate-800';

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
    <section aria-labelledby="product-unit-select-heading" className="his-premium-card mt-6 space-y-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 p-4 shadow-[0_16px_44px_-20px_rgba(15,23,42,0.25)] sm:p-6 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-[#0A4D73] before:via-[#1283C3] before:to-[#5FA8CF]">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0A4D73]">
          Đối chiếu trước khi nhập · Chỉ đọc
        </p>
        <h2 id="product-unit-select-heading" className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
          Đơn vị hiệu lực cho chọn sản phẩm
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
          Danh sách đơn vị đang hiệu lực mà form sản phẩm gốc dùng cho ô đơn vị
          nhỏ nhất và đơn vị sản phẩm. Panel chỉ đọc để đối chiếu trước khi nhập;
          không ghi dữ liệu.
        </p>
        {error ? (
          <p role="alert" className="his-state his-state-error mt-3 flex items-start gap-3 text-sm text-red-800">
            <PremiumStateIcon variant="error" />
            <span className="min-w-0 break-words pt-2">{error}</span>
          </p>
        ) : null}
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
      <p data-testid="product-unit-count" className="inline-flex max-w-full flex-wrap items-center rounded-full bg-[#F4F9FC] px-3 py-1.5 text-sm font-medium text-[#062F49] ring-1 ring-[#E3F0F7]">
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
      {/* dot-3321 premium đợt 5: chỉ số thật của panel đối chiếu;
          chưa tải hiện dấu gạch, không bịa số. */}
      <PremiumKpiStrip
        ariaLabel="Chỉ số đơn vị hiệu lực đang đối chiếu"
        items={[
          {
            label: 'Đơn vị hiệu lực',
            value: rows !== null && !busy && !error ? rows.length : '—',
            note: 'Danh sách form sản phẩm gốc sẽ điền',
            icon: 'box',
          },
          {
            label: 'Khớp từ khóa',
            value: rows !== null && !busy && !error ? filtered.length : '—',
            note: 'Theo ô tìm tên, mã hoặc ghi chú',
            icon: 'search',
          },
          {
            label: 'Đơn vị đang chọn',
            value: selected ? selected.name : 'Chưa chọn',
            note: selected
              ? 'Giá trị điền hiện ở thẻ chi tiết bên dưới'
              : 'Chọn một đơn vị để xem trước giá trị điền',
            icon: 'check',
          },
        ]}
      />
      {busy ? (
        <p role="status" className="his-state flex items-start gap-3 text-sm font-medium text-slate-700">
          <PremiumStateIcon variant="loading" />
          <span className="min-w-0 pt-2">Đang tải danh sách đơn vị hiệu lực…</span>
        </p>
      ) : null}
      {rows !== null && rows.length === 0 ? (
        <p data-testid="product-unit-empty" className="his-state his-state-empty flex items-start gap-3 text-[15px] leading-relaxed text-slate-700">
          <PremiumStateIcon variant="empty" />
          <span className="min-w-0 pt-2">
            Chưa có đơn vị sản phẩm nào đang hiệu lực. Khi có đơn vị được bật
            hiệu lực ở danh mục phía trên, danh sách chọn sẽ hiện tại đây.
          </span>
        </p>
      ) : null}
      <label className="block max-w-md text-sm font-semibold text-slate-700">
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
          <p data-testid="product-unit-filtered-count" className="text-sm font-medium text-slate-600" aria-live="polite">
            {filtered.length} đơn vị khớp
            {filtered.length > RENDER_CAP
              ? `, chỉ hiện ${RENDER_CAP} dòng đầu — hãy thu hẹp từ khóa`
              : ''}
            .
          </p>
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200" tabIndex={0} role="region" aria-label="Bảng Đơn vị hiệu lực cho chọn sản phẩm (cuộn ngang)">
            <table className="min-w-full text-sm">
              <caption className="sr-only">Đơn vị hiệu lực cho chọn sản phẩm</caption>
              <thead className="bg-gradient-to-r from-[#F4F9FC] via-white to-[#F4F9FC]/60">
                <tr>
                  <th scope="col" className={thCls}>Tên đơn vị</th>
                  <th scope="col" className={thCls}>Mã đơn vị</th>
                  <th scope="col" className={thCls}>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, RENDER_CAP).map((r) => (
                  <tr
                    key={r.Id}
                    data-selected={r.Id === selectedId ? 'true' : undefined}
                    className={`border-t border-slate-100 odd:bg-white even:bg-slate-50/60 hover:bg-[#F4F9FC]/70 ${
                      r.Id === selectedId ? 'bg-[#F4F9FC] font-medium shadow-[inset_4px_0_0_#0A4D73]' : ''
                    }`}
                  >
                    <td className={tdCls}>
                      {r.name}{' '}
                      <span className="his-badge">Hiệu lực</span>
                      {r.Id === selectedId ? (
                        <span className="his-badge">Đang chọn</span>
                      ) : null}
                    </td>
                    <td className={`${tdCls} break-all font-mono text-[13px]`}>{r.Id}</td>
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
          className="relative overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-br from-[#F4F9FC]/90 via-white to-[#F4F9FC]/40 p-4 text-sm text-slate-700 shadow-md shadow-[#04263B]/5 ring-1 ring-white sm:p-5"
        >
          <p id="product-unit-fill-preview-title" className="font-bold text-slate-900">
            Giá trị form sản phẩm gốc sẽ điền khi chọn đơn vị này:
          </p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {Object.entries(productUnitFill(selected)).map(([k, v]) => (
              <li key={k} className="min-w-0 break-words rounded-xl bg-white px-3 py-2 ring-1 ring-[#E3F0F7]">
                <span className="his-code-chip">{k}</span>{' '}
                <span className="font-semibold text-slate-900">= {v}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      </div>
    </section>
  );
}
