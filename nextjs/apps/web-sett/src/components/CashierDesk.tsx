'use client';

import { bffCount, bffErrorText, bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BlockedPanel } from './BlockedPanel';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue } from '@/lib/money';
import {
  deskDeptOptions,
  feesLabel,
  filterDeskRows,
  groupDeskByDept,
  summarizeDesk,
  unpaidLabel,
  type CashierDeskRow,
} from '@/lib/cashier-desk';
import { queueRowKey } from '@/lib/queue-board';

/**
 * Bàn thu ngân ngoại trú (#41, dot-36) — dữ liệu THẬT qua BFF mới
 * /api/sett/cashier-desk (Sett.API 7002: hàng đợi + reg-record ghf/zlf +
 * Y028 cờ nợ theo mzh, CHỈ ĐỌC).
 *
 * Một màn hình cho thu ngân ca trực biết ai còn nợ trước khi bệnh nhân ra
 * về: số thứ tự + tên + khoa/bác sĩ + phí khám đã trả + cờ "còn đơn chưa
 * trả" (bấm cờ -> sang /tra-cuu-thu-phi?mzh= xem chi tiết đơn, dot-34).
 * Tự làm mới 60 giây + nút "Làm mới ngay" + tìm nhanh theo tên/mã + lọc
 * theo khoa. Demo chỉ 1 ca chờ (mzh 2410120860003, ghf 0, zlf 15, Y028
 * rỗng thật) nên cờ hiện "Không nợ" là đúng dữ liệu, không phải lỗi.
 *
 * KHÁC trang /thu-ngan-ngoai-tru (OutpatCharge — thu phí ghi thật
 * BLOCKED-NO-API vì chưa có API ghi): trang này CHỈ TRA CỨU, không có nút
 * thu phí/thanh toán nào.
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang): Y028 không có endpoint batch — BFF
 * gọi theo từng mzh (tối đa 5 cùng lúc, cache 60 giây theo mzh); phí
 * ghf/zlf lấy từ reg-record, ca nào không có hồ sơ khớp thì hiện "Chưa có
 * dữ liệu phí" chứ không hiện 0 ₫.
 */
const AUTO_REFRESH_MS = 60_000;

export function CashierDesk() {
  const [rows, setRows] = useState<CashierDeskRow[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [dept, setDept] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const seqRef = useRef(0); // dot-1664: auto-refresh chồng load chậm, bản cũ không ghi đè bản mới

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sett/cashier-desk');
      const raw = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        data?: unknown;
      } | null;
      // dot-1786: data chưa tin cậy -> bffObject narrow (mảng/chuỗi -> null,
      // cùng nhánh lỗi như guard rows cũ), literal total dot-1602 giữ nguyên.
      const json = raw ? { ok: raw.ok, error: raw.error, data: bffObject(raw.data) } : null;
      if (seq !== seqRef.current) return;
      if (json?.ok !== true || !json?.data || !Array.isArray(json.data.rows)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        setRows(null);
        return;
      }
      const rows = bffObjectRows<CashierDeskRow>(json.data.rows);
      setRows(rows);
      setTotal(bffCount(json.data.total, rows.length));
      setLastRefresh(new Date());
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, load]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    // dot-1819: appliedKeyword trang thanh thong bao tu khoa gia
    // (filterDeskRows da trim khi loc); trim mot lan o day.
    setAppliedKeyword(keyword.trim());
  }

  const visibleRows = rows ? filterDeskRows(rows, appliedKeyword, dept) : [];
  const groups = groupDeskByDept(visibleRows);
  const summary = rows ? summarizeDesk(rows) : null;
  const deptOptions = rows ? deskDeptOptions(rows) : [];

  return (
    <div data-testid="cashier-desk" className="mt-4">
      <form
        onSubmit={onSearch}
        role="search"
        className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4"
      >
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm nhanh theo tên / số khám bệnh / số bệnh án
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: A Binh, 2410120860003…"
            aria-label="Tìm nhanh theo tên, số khám bệnh hoặc số bệnh án"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Đang tải…' : 'Tìm'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void load()}
            className="min-h-[44px] rounded-md border border-teal-700 px-4 text-sm font-semibold text-teal-800 disabled:opacity-50"
          >
            Làm mới ngay
          </button>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-5 w-5 accent-teal-700"
            />
            Tự làm mới mỗi 60 giây
          </label>
        </div>
        <p className="text-sm text-slate-600">
          {lastRefresh
            ? `Cập nhật lần cuối: ${lastRefresh.toLocaleTimeString('vi-VN', { hour12: false, timeZone: 'Asia/Ho_Chi_Minh' })}`
            : 'Chưa cập nhật.'}
          {total !== null ? ` · Tổng ${total} ca chờ khám (dữ liệu thật từ Sett.API).` : ''}
        </p>
      </form>

      {summary ? (
        <div
          data-testid="cashier-summary"
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          role="status"
        >
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-600">Ca chờ khám hôm nay</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{summary.total}</p>
          </div>
          <div className="rounded-md border border-amber-300 bg-amber-50 p-4">
            <p className="text-sm text-amber-800">Ca còn đơn chưa trả</p>
            <p className="mt-1 text-3xl font-bold text-amber-900">{summary.unpaidCases}</p>
          </div>
          <div className="rounded-md border border-teal-300 bg-teal-50 p-4">
            <p className="text-sm text-teal-800">Ca không nợ</p>
            <p className="mt-1 text-3xl font-bold text-teal-900">{summary.clearCases}</p>
            {summary.unknownCases > 0 ? (
              <p className="mt-1 text-sm text-teal-800">
                {summary.unknownCases} ca chưa rõ nợ (lỗi tra cứu Y028 — kiểm tra lại thủ công).
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {deptOptions.length > 1 ? (
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo khoa">
          <button
            type="button"
            onClick={() => setDept('')}
            aria-pressed={dept === ''}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold ${
              dept === '' ? 'bg-teal-700 text-white' : 'border border-slate-300 bg-white text-slate-800'
            }`}
          >
            Tất cả ({rows?.length ?? 0})
          </button>
          {deptOptions.map((o) => (
            <button
              key={o.dept}
              type="button"
              onClick={() => setDept(o.dept)}
              aria-pressed={dept === o.dept}
              className={`min-h-[44px] rounded-full px-4 text-sm font-semibold ${
                dept === o.dept ? 'bg-teal-700 text-white' : 'border border-slate-300 bg-white text-slate-800'
              }`}
            >
              {o.dept} ({o.count})
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được bàn thu ngân"
            endpoint="Sett.API 7002 — BookingESB Y028"
            unlock="Kiểm tra Sett.API đang chạy; nếu cơ sở dữ liệu Sett trống thì bàn rỗng là kết quả đúng."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading && rows === null ? (
        <p data-testid="cashier-loading" role="status" className="mt-4 text-sm text-slate-600">
          Đang tải bàn thu ngân…
        </p>
      ) : null}

      {!loading && rows !== null && visibleRows.length === 0 ? (
        <div data-testid="cashier-empty" role="status" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-900">Không có ca chờ khám</p>
          <p className="mt-1 text-sm text-slate-600">
            {appliedKeyword
              ? `Không có ca nào khớp từ khóa “${appliedKeyword}”.`
              : dept
                ? `Không có ca chờ ở khoa ${dept} lúc này — danh sách rỗng là kết quả đúng, không phải lỗi.`
                : 'Danh sách rỗng là kết quả đúng khi không có ca chờ khám — không phải lỗi.'}
          </p>
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <section
              key={g.dept}
              data-testid="cashier-group"
              data-dept={g.dept}
              aria-label={`Bàn thu ngân ${g.dept}`}
              className="min-w-0 rounded-md border border-slate-200 bg-white"
            >
              <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 bg-teal-50 px-4 py-3">
                <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">{g.dept}</h2>
                <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                  {g.rows.length} ca chờ
                </span>
              </header>
              <ul className="divide-y divide-slate-100">
                {g.rows.map((r, i) => (
                  <li key={`${queueRowKey(r)}-${i}`} /* dot-1839: trung mzh/fallback khong trung React key */ data-testid="cashier-row" className="flex min-w-0 items-start gap-3 px-4 py-3">
                    <span className="w-12 shrink-0 text-center text-4xl font-bold leading-none text-teal-800">
                      <span className="sr-only">Số thứ tự: </span>
                      {formatCountValue(r.queno)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-base font-semibold text-slate-900">
                        {formatTextValue(r.brxm)}
                      </span>
                      <span className="mt-0.5 block break-words text-sm text-slate-600">
                        {formatTextValue(r.ysxm) !== '—' ? `BS ${formatTextValue(r.ysxm)}` : 'Chưa phân bác sĩ'} · {formatDateTimeVi(r.ghsj)}
                      </span>
                      <span className="mt-0.5 block break-words text-sm text-slate-600">
                        {formatTextValue(r.mzh) !== '—' ? `Số khám: ${formatTextValue(r.mzh)}` : ''}
                        {formatTextValue(r.mjzbzValue) !== '—' ? ` · ${formatTextValue(r.mjzbzValue)}` : ''}
                      </span>
                      <span className="mt-0.5 block break-words text-sm font-medium text-slate-800">
                        {feesLabel(r)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      {r.unpaidStatus === 'unpaid' && typeof r.mzh === 'string' && r.mzh.trim() !== '' ? (
                        <Link prefetch={false}
                          href={`/tra-cuu-thu-phi?mzh=${encodeURIComponent(r.mzh)}`}
                          data-testid="cashier-unpaid-flag"
                          className="inline-block min-h-[44px] rounded-md bg-amber-600 px-3 py-2 text-center text-sm font-semibold text-white"
                        >
                          {unpaidLabel(r)}
                          <span className="block text-xs font-normal">Bấm để xem đơn →</span>
                        </Link>
                      ) : r.unpaidStatus === 'clear' ? (
                        <span
                          data-testid="cashier-clear-flag"
                          className="inline-block rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-800"
                        >
                          Không nợ
                        </span>
                      ) : (
                        <span
                          data-testid="cashier-unknown-flag"
                          className="inline-block rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700"
                        >
                          Chưa rõ — lỗi tra cứu
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Trang này chỉ tra cứu — không có nút thu phí hay thanh toán (thu phí ghi ở trang Thu ngân
        ngoại trú). Y028 không có điểm cuối tra cứu gộp nên hệ thống gọi theo từng số khám bệnh (tối đa 5 cùng lúc,
        kết quả nợ được nhớ 60 giây trong phiên máy chủ). Ca nào không lấy được phí khám thì hiện “Chưa có dữ liệu
        phí” chứ không hiện 0 ₫.
      </p>
    </div>
  );
}
