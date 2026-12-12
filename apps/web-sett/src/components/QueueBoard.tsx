'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BlockedPanel } from './BlockedPanel';
import { CsvExportButton } from './CsvExportButton';
import { buildCsvDocument, csvFileName, queueRowsToSection } from '@/lib/csv-export';
import { filterQueueRowsByDept } from '@/lib/dept-waiting';
import { formatDateTimeVi } from '@/lib/money';
import {
  formatSnapshotTimeVi,
  isQueueSnapshotData,
  loadOfflineSnapshot,
  QUEUE_SNAPSHOT_KEY,
  saveOfflineSnapshot,
} from '@/lib/offline-snapshot';
import { deptLabel, filterQueueRows, groupQueueByDept, queueRowKey } from '@/lib/queue-board';
import type { QueueRow } from '@/lib/queue-board';

/**
 * Bảng hàng đợi khám ngoại trú — dữ liệu THẬT qua BFF /api/sett/registration
 * (Sett.API 7002 OutPatientRegistrationQuery, không cần JWT).
 * Pattern: FPT eHospital Smart Queue + Cerner Ambulatory Organizer + Oracle
 * Patient Queue — nhóm theo khoa, số thứ tự lớn, tự làm mới định kỳ,
 * tìm nhanh theo tên/mã, nút Refresh Now.
 *
 * "Gọi số" CHỈ là trạng thái hiển thị cục bộ trên màn hình này (lưu trong
 * state trình duyệt, mất khi tải lại trang) — KHÔNG ghi DB: đổi trạng thái
 * check-in là ghi đăng ký mới, BLOCKED-NO-API `sett-register`
 * (OutpatientReg/mz_gh chỉ Sett Web 5221 ghi được). Giá trị mjzbzValue có
 * thể còn chữ Trung trong dữ liệu thật — hiển thị nguyên, không tự dịch.
 *
 * Lọc theo khoa (tính năng #34, dot-28): prop initialDept từ ?khoa= của
 * /khoa-dang-kham — lọc client-side SAU khi fetch, cùng với lọc keyword
 * (không có khoa thì hành vi mặc định không đổi). CSV #28 chỉ xuất các
 * dòng đang hiển thị nên tự đúng khi lọc theo khoa.
 */
const AUTO_REFRESH_MS = 30_000;

export function QueueBoard({ initialDept = '' }: { initialDept?: string }) {
  const [rows, setRows] = useState<QueueRow[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [called, setCalled] = useState<Record<string, string>>({});
  const keywordRef = useRef('');
  keywordRef.current = appliedKeyword;
  // Snapshot offline #30: giờ lưu snapshot đang hiển thị (null = dữ liệu tươi).
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [showingSnapshot, setShowingSnapshot] = useState(false);

  /**
   * Khôi phục snapshot hàng đợi đã lưu (chỉ dữ liệu công khai: queno + tên +
   * khoa — đã hiện trên bảng chờ). Trả true khi có snapshot hợp lệ.
   */
  const restoreSnapshot = useCallback((): boolean => {
    const snap = loadOfflineSnapshot(QUEUE_SNAPSHOT_KEY, isQueueSnapshotData);
    if (!snap) return false;
    setRows(snap.data.rows);
    setTotal(snap.data.total);
    setSnapshotAt(snap.savedAt);
    setShowingSnapshot(true);
    setError(null);
    return true;
  }, []);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ q, rows: '50', page: '1' });
      const res = await fetch(`/api/sett/registration?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { list: QueueRow[]; pagination?: { records?: number } };
      };
      if (!json.ok || !json.data) {
        // BFF trả lỗi (máy chủ còn trả lời): KHÔNG dùng snapshot — snapshot
        // chỉ dành cho mất mạng (fetch throw), không che lỗi server.
        setError(json.error ?? 'Không tải được dữ liệu');
        setRows(null);
        return;
      }
      const total = json.data.pagination?.records ?? json.data.list.length;
      setRows(json.data.list);
      setTotal(total);
      setLastRefresh(new Date());
      // Lưu snapshot mỗi lần tải tươi thành công (ghi đè bản cũ).
      saveOfflineSnapshot(QUEUE_SNAPSHOT_KEY, { rows: json.data.list, total });
      setSnapshotAt(null);
      setShowingSnapshot(false);
    } catch {
      // Mất mạng / không tới được BFF: hiện snapshot đã tải gần nhất (kèm giờ).
      if (!restoreSnapshot()) {
        setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
        setRows(null);
      }
    } finally {
      setLoading(false);
    }
  }, [restoreSnapshot]);

  useEffect(() => {
    void load('');
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void load(keywordRef.current);
    }, AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, load]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedKeyword(keyword);
    void load(keyword.trim());
  }

  function callNumber(row: QueueRow) {
    const key = queueRowKey(row);
    setCalled((prev) => ({ ...prev, [key]: new Date().toLocaleTimeString('vi-VN', { hour12: false }) }));
  }

  const visibleRows = rows ? filterQueueRowsByDept(filterQueueRows(rows, appliedKeyword), initialDept) : [];
  const groups = groupQueueByDept(visibleRows);
  const deptFilter = initialDept.trim();
  const deptFilterActive = deptFilter !== '';

  return (
    <div data-testid="queue-board" className="mt-4">
      {/* Lọc theo khoa #34: banner rõ ràng + xóa lọc + về danh sách khoa. */}
      {deptFilterActive ? (
        <div
          data-testid="queue-dept-filter-banner"
          role="status"
          className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-teal-300 bg-teal-50 p-4"
        >
          <p className="text-sm font-semibold text-teal-900">
            Đang lọc theo khoa: {deptFilter} — {visibleRows.length} ca
          </p>
          <Link
            href="/hang-doi-kham"
            className="inline-block min-h-[44px] rounded-md border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
          >
            Xóa lọc
          </Link>
          <Link href="/khoa-dang-kham" className="text-sm font-medium text-teal-700 hover:underline">
            ← Về danh sách khoa
          </Link>
        </div>
      ) : null}
      <form
        onSubmit={onSearch}
        role="search"
        className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-4"
      >
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm nhanh theo tên / số khám bệnh / số bệnh án / mã pinyin
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: A Binh, AB (mã pinyin), 2410120860003..."
            aria-label="Tìm nhanh theo tên, số khám bệnh, số bệnh án hoặc mã pinyin"
            className="min-h-[44px] min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Đang tải...' : 'Tìm'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(keywordRef.current)}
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
            Tự làm mới mỗi 30 giây
          </label>
        </div>
        <p className="text-sm text-slate-600">
          {lastRefresh
            ? `Cập nhật lần cuối: ${lastRefresh.toLocaleTimeString('vi-VN', { hour12: false })}`
            : 'Chưa cập nhật.'}
          {total !== null ? ` · Tổng ${total} ca chờ khám (dữ liệu thật từ Sett.API).` : ''}
        </p>
      </form>

      {/* Snapshot offline #30: mất mạng thì hiện dữ liệu đã tải gần nhất, KÈM RÕ GIỜ — không bao giờ hiện dữ liệu cũ mà không ghi giờ. */}
      {showingSnapshot && snapshotAt ? (
        <div
          data-testid="queue-offline-banner"
          role="status"
          className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4"
        >
          <p className="font-semibold text-amber-900">
            Bạn đang ngoại tuyến — hiển thị dữ liệu đã tải trước đó
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Dữ liệu lúc {formatSnapshotTimeVi(snapshotAt)}, chưa cập nhật — kiểm tra lại khi có mạng.
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Chỉ số thứ tự + tên + khoa đã hiện công khai trên bảng chờ mới được lưu — không lưu dữ liệu
            tra cứu cá nhân. Bấm “Làm mới ngay” để thử tải lại khi có mạng.
          </p>
        </div>
      ) : null}

      {/* Xuất CSV — tính năng #28: chỉ các dòng ĐANG HIỂN THỊ (đã lọc theo từ khóa). */}
      <CsvExportButton
        csv={buildCsvDocument({
          source: 'Bảng hàng đợi khám ngoại trú (/hang-doi-kham)',
          sections: [queueRowsToSection(visibleRows)],
        })}
        fileName={csvFileName('hang-doi-kham')}
        hasData={visibleRows.length > 0}
        loading={loading}
        error={error !== null}
      />

      {error ? (
        <div className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được bảng hàng đợi"
            endpoint="Sett.API 7002 — POST api/Patient/OutPatientRegistrationQuery"
            unlock="Kiểm tra Sett.API 7002 đang chạy; nếu DB Sett trống thì bảng rỗng là kết quả đúng."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}

      {loading && rows === null ? (
        <p data-testid="queue-loading" role="status" className="mt-4 text-sm text-slate-600">
          Đang tải bảng hàng đợi...
        </p>
      ) : null}

      {!loading && rows !== null && visibleRows.length === 0 ? (
        <div data-testid="queue-empty" role="status" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-900">Không có ca chờ khám</p>
          <p className="mt-1 text-sm text-slate-600">
            {deptFilterActive
              ? `Không có ca chờ ở khoa ${deptFilter} lúc này — danh sách rỗng là kết quả đúng, không phải lỗi.`
              : appliedKeyword
                ? `Không có ca nào khớp từ khóa “${appliedKeyword}”.`
                : 'Danh sách rỗng là kết quả đúng khi không có ca chờ khám — không phải lỗi.'}
          </p>
          {deptFilterActive ? (
            <p className="mt-3">
              <Link
                href="/hang-doi-kham"
                className="inline-block min-h-[44px] rounded-md border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800"
              >
                Xóa lọc
              </Link>
            </p>
          ) : null}
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <section
              key={g.dept}
              data-testid="queue-group"
              data-dept={g.dept}
              aria-label={`Hàng đợi ${g.dept}`}
              className="min-w-0 rounded-md border border-slate-200 bg-white"
            >
              <header className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 bg-teal-50 px-4 py-3">
                <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">{deptLabel(g.dept)}</h2>
                <span className="shrink-0 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                  {g.rows.length} ca chờ
                </span>
              </header>
              <ul className="divide-y divide-slate-100">
                {g.rows.map((r) => {
                  const key = queueRowKey(r);
                  const calledAt = called[key];
                  return (
                    <li key={key} data-testid="queue-row" className="flex min-w-0 items-start gap-3 px-4 py-3">
                      <span className="w-12 shrink-0 text-center text-4xl font-bold leading-none text-teal-800">
                        <span className="sr-only">Số thứ tự: </span>
                        {r.queno ?? '—'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-base font-semibold text-slate-900">
                          {r.brxm ?? '—'}
                        </span>
                        <span className="mt-0.5 block break-words text-sm text-slate-600">
                          {r.ysxm ? `BS ${r.ysxm}` : 'Chưa phân bác sĩ'} · {formatDateTimeVi(r.ghsj)}
                        </span>
                        <span className="mt-0.5 block break-words text-sm text-slate-600">
                          {r.mzh ? `Số khám: ${r.mzh}` : ''}{' '}
                          {r.mjzbzValue ? `· ${r.mjzbzValue}` : ''}
                          {r.brxzmc ? ` · ${r.brxzmc}` : ''}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        {calledAt ? (
                          <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                            Đã gọi {calledAt}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => callNumber(r)}
                            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-800"
                          >
                            Gọi số
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      <p className="mt-4 text-xs text-slate-500">
        Nút “Gọi số” chỉ hiển thị lượt gọi trên màn hình này, không ghi vào cơ sở dữ liệu — đổi trạng thái
        check-in cần ghi đăng ký mới (BLOCKED-NO-API `sett-register`, chỉ Sett Web 5221 làm được).
      </p>
    </div>
  );
}
