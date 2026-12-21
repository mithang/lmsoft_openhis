'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { filterMedicines, jxCounts, type JxCount } from '@/lib/medicine-jx-filter';
import { identityText } from '@/lib/identity-text';

/** 1 thuốc — đúng field WebAPI.Manage `GetMedicinePage` trả (SysMedicineVVO). */
export interface MedicineRow {
  ypId?: number | null;
  ypCode?: string | null;
  ypmc?: string | null;
  py?: string | null;
  ypgg?: string | null;
  jl?: number | null;
  jldw?: string | null;
  zxdw?: string | null;
  lsj?: number | null;
  jx?: string | null;
  ycmc?: string | null;
  [key: string]: unknown;
}

/**
 * dot-2105 (partial-fix60): total/page/totalPages trần còn sót mẫu
 * dot-2104 — Infinity (JSON 1e999) ở totalPages vòng gom jx
 * `while (p <= pages)` fetch vô hạn, âm/lẻ/chuỗi/1e21 thành phân
 * trang giả, dòng null/số/chuỗi/mảng lồng crash render/dedupe.
 * BFF total int>=0 (zod) + totalPages = ceil(total/pageSize) nên
 * total chỉ nhận safe-integer >=0 (còn lại lùi số dòng object thật,
 * khi đó mới tin totalPages safe-integer >=1), totalPages suy lại
 * từ total thật, page kẹp [1, totalPages], hỏng lùi trang đã xin.
 */
export function medicinePageState(
  data: unknown,
  total: unknown,
  page: unknown,
  totalPages: unknown,
  requestedPage: unknown,
  pageSize = 20,
): { rows: MedicineRow[]; total: number; page: number; totalPages: number } {
  const rows = Array.isArray(data)
    ? data.filter(
        (r): r is MedicineRow => !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(pageSize, 1) ?? 20;
  const validTotal = safeInt(total, 0);
  const guardedTotal = validTotal !== null ? Math.max(validTotal, rows.length) : rows.length;
  const derivedPages = Math.max(1, Math.ceil(guardedTotal / size));
  const guardedPages =
    validTotal !== null ? derivedPages : (safeInt(totalPages, 1) ?? derivedPages);
  const wanted = safeInt(page, 1) ?? safeInt(requestedPage, 1) ?? 1;
  return {
    rows,
    total: guardedTotal,
    page: Math.min(wanted, guardedPages),
    totalPages: guardedPages,
  };
}

function cell(v: unknown, key?: string): string {
  return formatCellValue(v, key);
}

function dose(row: MedicineRow): string {
  if (row.jl === null || row.jl === undefined) return '—';
  return `${row.jl}${row.jldw ? ` ${row.jldw}` : ''}`;
}

/**
 * Danh mục thuốc (dot-115 #127 (mẫu HOSP dot-81 + lọc jx dot-109) lọc theo mã dạng bào chế `jx`).
 * Bảng thuốc qua BFF /api/danh-muc/thuoc ← WebAPI.Manage 8016 `GetMedicinePage`
 * (app-token PDS → API.Manage). Tìm theo tên/mã (keyword khớp ypCode hoặc
 * ypmc.Contains phía API), phân trang server-side. Chỉ đọc; đủ 4 trạng thái
 * loading / không tìm thấy / lỗi / có dữ liệu.
 * Dạng bào chế chỉ có mã `jx` — bảng hiện mã, KHÔNG dịch mã thành tên.
 * Tên nhà máy dược `ycmc` hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa dịch).
 *
 * Lọc `jx`: vendor `GetMedicinePage` KHÔNG hỗ trợ lọc jx server-side
 * (chỉ keyword/code/ypdm) nên lọc client-side trên toàn bộ 300 dòng đã tải
 * (BFF pageSize=100 × 3 trang, tải 1 lần lúc mở trang để đếm số thuốc/mã).
 * Không chọn mã = hành vi cũ (phân trang server-side, đủ 300 thuốc);
 * chọn 1 mã = bảng chuyển sang lọc client-side (jx + từ khóa đã tìm) với
 * phân trang client-side 20 dòng/trang. Nếu tải toàn bộ thất bại, bộ lọc tắt
 * nhưng bảng thuốc vẫn dùng được như cũ.
 */
export function MedicineSearch() {
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [rows, setRows] = useState<MedicineRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [selectedJx, setSelectedJx] = useState('');
  const [allRows, setAllRows] = useState<MedicineRow[] | null>(null);
  const [jxOptions, setJxOptions] = useState<JxCount[]>([]);
  const [jxLoading, setJxLoading] = useState(true);
  const [jxError, setJxError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const allRowsRef = useRef<MedicineRow[] | null>(null);

  /** Lọc client-side (chế độ đã chọn mã jx): jx + từ khóa đã tìm, 20 dòng/trang. */
  const applyClientFilter = useCallback((jx: string, kw: string, p: number) => {
    // dot-1967: lọc client-side là kết quả mới nhất — vô hiệu hóa load
    // server đang bay, response cũ không đè bảng đã lọc theo jx/từ khóa.
    seqRef.current += 1;
    setLoading(false);
    setError(null);
    const current = allRowsRef.current;
    if (!current) return;
    const filtered = filterMedicines(current, { jx, keyword: kw });
    const pages = Math.max(1, Math.ceil(filtered.length / 20));
    const safePage = Math.min(Math.max(1, p), pages);
    setRows(filtered.slice((safePage - 1) * 20, safePage * 20));
    setTotal(filtered.length);
    setPage(safePage);
    setTotalPages(pages);
    setSearched(true);
  }, []);

  const load = useCallback(async (kw: string, p: number) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/danh-muc/thuoc?keyword=${encodeURIComponent(kw)}&page=${p}&pageSize=20`,
      );
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: MedicineRow[];
        total?: number;
        page?: number;
        totalPages?: number;
      };
      if (seq !== seqRef.current) return;
      if (!res.ok || json.ok !== true || !Array.isArray(json.data)) {
        // dot-2105: error object/mảng qua ?? thành '[object Object]'.
        setError(
          typeof json.error === 'string' && json.error.trim()
            ? json.error.trim()
            : `Không tải được danh sách thuốc (HTTP ${res.status})`,
        );
        setRows(null);
      } else {
        const pageState = medicinePageState(json.data, json.total, json.page, json.totalPages, p);
        setRows(pageState.rows);
        setTotal(pageState.total);
        setPage(pageState.page);
        setTotalPages(pageState.totalPages);
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('', 1);
  }, [load]);

  /** Tải toàn bộ danh mục (pageSize=100) 1 lần để đếm số thuốc/mã jx. */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const collected: MedicineRow[] = [];
        let p = 1;
        let pages = 1;
        while (p <= pages) {
          const res = await fetch(`/api/danh-muc/thuoc?keyword=&page=${p}&pageSize=100`);
          const json = (await res.json()) as {
            ok: boolean;
            error?: string;
            data?: MedicineRow[];
            total?: number;
            totalPages?: number;
          };
          if (!res.ok || json.ok !== true || !Array.isArray(json.data)) {
            throw new Error(
              typeof json.error === 'string' && json.error.trim()
                ? json.error.trim()
                : `Không tải được danh mục thuốc (HTTP ${res.status})`,
            );
          }
          // dot-2105: pages qua guard (Infinity từng fetch vô hạn),
          // dòng không-object lọc trước dedupe; trang rỗng thì dừng
          // gom thay vì xin tiếp các trang sau cũng rỗng.
          const pageState = medicinePageState(json.data, json.total, p, json.totalPages, p, 100);
          collected.push(...pageState.rows);
          pages = pageState.totalPages;
          if (pageState.rows.length === 0) break;
          p += 1;
        }
        if (cancelled) return;
        // dot-1967: dedupe theo ypId (fallback ypCode) — trang chồng
        // nhau không nhân đôi dòng/đếm jx/khóa React. dot-2060:
        // ypId/ypCode qua identityText — bool/object/mảng/Infinity
        // không thành khóa dedupe giả ('true'/'[object Object]'/
        // ['1'] thành '1') làm rớt dòng thật; rác coi như thiếu mã.
        const seen = new Set<string>();
        const deduped = collected.filter((r) => {
          const ypId = identityText(r.ypId);
          const ypCode = identityText(r.ypCode);
          const k = ypId ? `id:${ypId}` : ypCode ? `code:${ypCode}` : '';
          if (!k) return true;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        collected.length = 0;
        collected.push(...deduped);
        allRowsRef.current = collected;
        setAllRows(collected);
        setJxOptions(jxCounts(collected));
      } catch (e) {
        if (cancelled) return;
        setJxError(friendlyErrorMessage(e, 'Không tải được danh sách mã dạng bào chế'));
      } finally {
        if (!cancelled) setJxLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const kw = keyword.trim();
    setSearchedKeyword(kw);
    if (selectedJx !== '' && allRowsRef.current) {
      applyClientFilter(selectedJx, kw, 1);
    } else {
      void load(kw, 1);
    }
  }

  function onSelectJx(jx: string) {
    setSelectedJx(jx);
    if (jx === '') {
      void load(searchedKeyword, 1);
    } else if (allRowsRef.current) {
      applyClientFilter(jx, searchedKeyword, 1);
    }
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    if (selectedJx !== '' && allRowsRef.current) {
      applyClientFilter(selectedJx, searchedKeyword, p);
    } else {
      void load(searchedKeyword, p);
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm thuốc (tên / mã)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: Hong hoa, 00001904-1, asplcrp"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm thuốc"
            data-testid="medicine-search-keyword"
          />
        </label>
        <label className="min-w-0 basis-56">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Dạng bào chế (mã jx)
          </span>
          <select
            value={selectedJx}
            onChange={(e) => onSelectJx(e.target.value)}
            disabled={jxLoading || jxError !== null || allRows === null}
            aria-label="Lọc theo mã dạng bào chế"
            data-testid="medicine-search-jx-filter"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">
              Tất cả dạng bào chế{allRows ? ` (${allRows.length} thuốc)` : ''}
            </option>
            {jxOptions.map((o) => (
              <option key={o.jx} value={o.jx}>
                Mã {o.jx} — {o.count} thuốc
              </option>
            ))}
          </select>
        </label>
        <AppButton type="submit" disabled={loading}>
          Tìm kiếm
        </AppButton>
      </form>
      {jxError && (
        <p data-testid="medicine-search-jx-error" role="alert" className="text-sm text-amber-700">
          Không tải được danh sách mã dạng bào chế nên bộ lọc tạm tắt — bảng thuốc bên dưới vẫn dùng
          được như thường.
        </p>
      )}

      <div data-testid="medicine-search-board">
        {loading && <p data-testid="medicine-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="medicine-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <p data-testid="medicine-search-empty">
            {selectedJx !== ''
              ? `Không có thuốc nào mang mã dạng bào chế ${selectedJx}${searchedKeyword ? ` với từ khóa “${searchedKeyword}”` : ''}.`
              : 'Không tìm thấy thuốc nào với từ khóa đã nhập.'}
          </p>
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách thuốc" className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-3 font-medium">Mã thuốc</th>
                    <th className="px-4 py-3 font-medium">Tên thuốc</th>
                    <th className="px-4 py-3 font-medium">Quy cách thuốc</th>
                    <th className="px-4 py-3 font-medium">Hệ số chuyển đổi liều</th>
                    <th className="px-4 py-3 font-medium">Đơn vị nhỏ nhất</th>
                    <th className="px-4 py-3 font-medium">Giá bán lẻ</th>
                    <th className="px-4 py-3 font-medium">Dạng bào chế (mã jx)</th>
                    <th className="px-4 py-3 font-medium">Tên nhà máy dược</th>
                    <th className="px-4 py-3 font-medium">
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={`${identityText(row.ypId) || identityText(row.ypCode) || identityText(row.ypmc) || 'row'}-${i}`}
                      className="border-b border-slate-100 last:border-0"
                      data-testid="medicine-search-row"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.ypCode)}</td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.ypmc)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">{cell(row.ypgg)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{dose(row)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.zxdw)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.lsj, 'lsj')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.jx)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">{cell(row.ycmc)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link prefetch={false}
                          href={`/danh-muc-thuoc/${encodeURIComponent(identityText(row.ypCode))}`}
                          className="font-medium text-teal-700 hover:underline"
                          data-testid="medicine-search-detail-link"
                        >
                          Xem chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
              <p className="text-sm text-slate-600" data-testid="medicine-search-count">
                {selectedJx !== ''
                  ? `Mã dạng bào chế ${selectedJx}: Tổng ${total} thuốc — trang ${page}/${totalPages}`
                  : `Tổng ${total} thuốc — trang ${page}/${totalPages}`}
              </p>
              <div className="flex items-center gap-2">
                <AppButton type="button" disabled={loading || page <= 1} onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <AppButton
                  type="button"
                  disabled={loading || page >= totalPages}
                  onClick={() => gotoPage(page + 1)}
                >
                  Trang sau
                </AppButton>
              </div>
            </div>
          </section>
        )}
        {!loading && !error && !searched && (
          <p className="text-sm text-slate-600">Đang tải danh sách thuốc…</p>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Nguồn: danh mục thuốc từ hệ thống gốc — chỉ đọc. Dạng bào chế chỉ có mã
        jx (không có tên dạng nên dropdown lọc và bảng đều hiện mã thô, không dịch mã thành tên).
        Chọn 1 mã để chỉ hiện thuốc có mã đó (lọc trên toàn bộ danh mục đã tải); chọn “Tất cả dạng
        bào chế” để xem đủ danh mục. Tên nhà máy dược hiển thị đúng dữ liệu gốc (chưa dịch). Không có giá
        trúng thầu/BHYT — chỉ có giá bán lẻ (lsj) và giá bán buôn (pfj).
      </p>
    </div>
  );
}
