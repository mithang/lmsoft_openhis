'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { formatViDecimalCell, formatViDecimalDisplay } from '@/lib/culture'; // dot-2544

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { filterMedicines, jxCounts, type JxCount } from '@/lib/medicine-jx-filter';
import { identityText } from '@/lib/identity-text';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2654/2694 X-36
import {
  CodeChip,
  PaginationSummary,
  TableEmptyState,
  TableLoadingState,
} from './PremiumDataTable'; // dot-3300 premium bảng/list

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

function cell(v: unknown, key?: string): string {
  // dot-1962: gia tri đệm/trắng đệm hiện nguyên van/o trong.
  const s = (formatViDecimalCell(v, key) ?? formatCellValue(v, key)).trim();
  return s || '—';
}

function dose(row: MedicineRow): string {
  if (row.jl === null || row.jl === undefined) return '—';
  // dot-2544: hàm lượng hiện comma vi-VN, không nội suy số thô.
  return `${formatViDecimalDisplay(row.jl)}${row.jldw ? ` ${row.jldw}` : ''}`;
}

/**
 * dot-2219 (partial-fix171, thay fallback dot-2106): spec .NET
 * BaseDataController.GetMedicinePage BusResult<PageResponseRow<
 * List<SysMedicineVVO>>> (service null -> FAIL, không SUCCESS+null)
 * + BFF manage-api PageDataSchema/toCatalogPage và route thuoc:
 * data mảng dòng object, total safe-integer >=0, page đúng trang
 * đã xin, rows.length=min(pageSize,max(0,total-(page-1)*pageSize)),
 * totalPages=max(1,ceil(total/pageSize)). Lệch invariant -> null
 * để UI/vòng gom jx báo lỗi tường minh, thay lọc lặng dòng rác /
 * Math.max nâng total / tin totalPages trần (fetch vô hạn).
 * Rỗng thật total=0/rows=[] và trang vượt cuối rows=[]/total>0
 * giữ nguyên; field nullable trong dòng giữ nguyên.
 * pageSize=20, vòng gom jx 100.
 */
export function medicinePageState(
  data: unknown,
  total: unknown,
  page: unknown,
  totalPages: unknown,
  requestedPage: unknown,
  pageSize = 20,
): { rows: MedicineRow[]; total: number; page: number; totalPages: number } | null {
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(pageSize, 1);
  const validTotal = safeInt(total, 0);
  const validPage = safeInt(page, 1);
  const wanted = safeInt(requestedPage, 1);
  if (!Array.isArray(data) || size === null || validTotal === null || validPage === null || wanted === null)
    return null;
  if (!data.every((r) => !!r && typeof r === 'object' && !Array.isArray(r))) return null;
  const derivedPages = Math.max(1, Math.ceil(validTotal / size));
  if (validPage !== wanted) return null;
  const expectedRows = Math.min(size, Math.max(0, validTotal - (validPage - 1) * size));
  if (data.length !== expectedRows) return null;
  if (totalPages !== derivedPages) return null;
  return { rows: data as MedicineRow[], total: validTotal, page: validPage, totalPages: derivedPages };
}

/**
 * Danh mục thuốc (dot-81 #81 + dot-109 #118 lọc theo mã dạng bào chế `jx`).
 * Bảng thuốc qua BFF /api/danh-muc/thuoc ← WebAPI.Manage 8016 `GetMedicinePage`
 * (app-token PDS → API.Manage). Tìm theo tên/mã (keyword khớp ypCode hoặc
 * ypmc.Contains phía API), phân trang server-side. Chỉ đọc; đủ 4 trạng thái
 * loading / không tìm thấy / lỗi / có dữ liệu.
 * Dạng bào chế chỉ có mã `jx` — bảng hiện mã, KHÔNG dịch mã thành tên.
 * Nhà sản xuất `ycmc` hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa dịch).
 *
 * Lọc `jx` (dot-109): vendor `GetMedicinePage` KHÔNG hỗ trợ lọc jx server-side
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
  // dot-2718 (review131 X-21): board kết quả là landmark đích
  // aria-controls của submit/phân trang + đích trả focus khi
  // nút đang focus bị disabled lúc tải làm focus rơi BODY.
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);
  // dot-2740 (review135 X-21): focus phân trang trả về nút gốc
  // (mẫu Catalog dot-2712/Diagnose dot-2734) thay vì board —
  // focusTargetRef = nút gốc + nút kề, null = trả về board
  // (tìm kiếm); focusArmedRef = đã qua chu kỳ loading thật;
  // loadingRef đồng bộ trong load().
  const focusTargetRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const focusArmedRef = useRef(false);
  const loadingRef = useRef(false);
  const allRowsRef = useRef<MedicineRow[] | null>(null);

  /** Lọc client-side (chế độ đã chọn mã jx): jx + từ khóa đã tìm, 20 dòng/trang. */
  const applyClientFilter = useCallback((jx: string, kw: string, p: number) => {
    const current = allRowsRef.current;
    if (!current) return;
    // dot-1962: lọc client là kết qua mới nhất; hủy load server
    // đang chờ (tìm/chọn '' trước do) kéo về muon ghi đè bằng lọc
    // jx, và tat loading kẹt của load bi hủy.
    ++seqRef.current;
    loadingRef.current = false;
    setLoading(false);
    setError(null);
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
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    setPage(p); // dot-2694 X-36: nhãn loading nói đúng trang đang xin
    try {
      let wanted = p;
      for (;;) {
        const res = await fetch(
          `/api/danh-muc/thuoc?keyword=${encodeURIComponent(kw)}&page=${wanted}&pageSize=20`,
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
          // dot-2106: error object/mảng qua ?? thành '[object Object]'.
          setError(
            typeof json.error === 'string' && json.error.trim()
              ? json.error.trim()
              : `Không tải được danh sách thuốc (HTTP ${res.status})`,
          );
          setRows(null);
        } else {
          const pageState = medicinePageState(json.data, json.total, json.page, json.totalPages, wanted);
          if (pageState === null) {
            // dot-2219: payload lệch invariant BFF/.NET -> lỗi tường minh.
            setError('Dữ liệu thuốc không đúng định dạng, vui lòng thử lại');
            setRows(null);
          } else {
            // dot-2654 X-36: trang vượt cuối khi dữ liệu thu hẹp
            // -> kẹp về trang cuối thật + tải lại, không hiện rỗng
            // giả "không tìm thấy" + mất pager (mẫu dot-2648).
            const clamped = clampedPagedPage(wanted, pageState.totalPages);
            if (clamped < wanted) {
              wanted = clamped;
              continue;
            }
            setRows(pageState.rows);
            setTotal(pageState.total);
            setPage(pageState.page);
            setTotalPages(pageState.totalPages);
          }
        }
        break;
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) {
        loadingRef.current = false;
        setLoading(false);
      }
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
            page?: number;
            totalPages?: number;
          };
          if (!res.ok || json.ok !== true || !Array.isArray(json.data)) {
            throw new Error(
              typeof json.error === 'string' && json.error.trim()
                ? json.error.trim()
                : `Không tải được danh mục thuốc (HTTP ${res.status})`,
            );
          }
          // dot-2219: kiểm page thật của BFF; lệch invariant ->
          // throw để jxError tường minh, không gom thiếu dòng lặng.
          const pageState = medicinePageState(json.data, json.total, json.page, json.totalPages, p, 100);
          if (pageState === null) throw new Error('Dữ liệu thuốc không đúng định dạng');
          collected.push(...pageState.rows);
          pages = pageState.totalPages;
          if (pageState.rows.length === 0) break;
          p += 1;
        }
        if (cancelled) return;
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

  // dot-2740 (review135 X-21): chỉ trả focus khi đã rơi về
  // BODY sau tìm/đổi trang — không cướp focus nếu người dùng
  // đã tab đi nơi khác, không chạy ở tải đầu. Pending chỉ
  // tiêu sau chu kỳ loading thật (armed; đường lọc client
  // Medicine arm sẵn ở handler), hoãn qua microtask kiểm tra
  // lại loadingRef để chu kỳ tải mới giữ pending chờ. Đích
  // phân trang: nút gốc enabled → nút kề enabled → board
  // (lỗi/rỗng nav unmount); tìm kiếm về board.
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (loading) {
      focusArmedRef.current = true;
      return;
    }
    if (!focusArmedRef.current) return;
    queueMicrotask(() => {
      if (!pendingFocusRef.current || loadingRef.current) return;
      pendingFocusRef.current = false;
      focusArmedRef.current = false;
      if (document.activeElement === document.body) {
        const target = focusTargetRef.current;
        const origin = target
          ? (document.getElementById(target.id) as HTMLButtonElement | null)
          : null;
        const sibling = target
          ? (document.getElementById(target.fallbackId) as HTMLButtonElement | null)
          : null;
        const dest =
          origin && !origin.disabled ? origin : sibling && !sibling.disabled ? sibling : null;
        if (dest) dest.focus();
        else resultsRef.current?.focus();
      }
    });
  }, [loading, page, rows]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    pendingFocusRef.current = true;
    focusTargetRef.current = null;
    // dot-2740: lọc client không có chu kỳ loading — arm sẵn
    // để effect tiêu pending ở commit đổi kết quả.
    const clientFilter = selectedJx !== '' && allRowsRef.current !== null;
    focusArmedRef.current = clientFilter;
    const kw = keyword.trim();
    setSearchedKeyword(kw);
    if (clientFilter) {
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
    pendingFocusRef.current = true;
    focusTargetRef.current =
      p > page
        ? { id: 'medicine-search-next', fallbackId: 'medicine-search-prev' }
        : { id: 'medicine-search-prev', fallbackId: 'medicine-search-next' };
    const clientFilter = selectedJx !== '' && allRowsRef.current !== null;
    focusArmedRef.current = clientFilter;
    if (clientFilter) {
      applyClientFilter(selectedJx, searchedKeyword, p);
    } else {
      void load(searchedKeyword, p);
    }
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      <form
        role="search"
        aria-label="Tìm thuốc"
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm thuốc (tên / mã / mã vần)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: Hong hoa, 00001904-1, asplcrp"
            className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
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
            className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-600"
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
        <AppButton type="submit" disabled={loading} aria-controls="medicine-search-results">
          Tìm kiếm
        </AppButton>
      </form>
      {jxError && (
        <p data-testid="medicine-search-jx-error" role="alert" className="text-sm text-amber-700">
          Không tải được danh sách mã dạng bào chế nên bộ lọc tạm tắt — bảng thuốc bên dưới vẫn dùng
          được như thường.
        </p>
      )}

      <div
        id="medicine-search-results"
        ref={resultsRef}
        role="region"
        aria-label="Kết quả tra cứu thuốc"
        tabIndex={-1}
        data-testid="medicine-search-board"
      >
        {/* dot-2694 X-36: nhãn đếm aria-live bền vững 3 trạng thái
            (loading/lỗi/rỗng-thật), không unmount theo section rows>0;
            tiền tố mã dạng bào chế giữ nguyên. */}
        <p className="his-table-count mb-3" data-testid="medicine-search-count" aria-live="polite">
          {selectedJx !== '' ? `Mã dạng bào chế ${selectedJx}: ` : ''}
          {pagedCountStateLabel({
            loading: loading || !searched,
            error: error ?? '',
            total: searched && !error ? total : null,
            unit: 'thuốc',
            page,
            totalPages: searched && !error ? totalPages : null,
          })}
        </p>
        {loading && (
          <TableLoadingState data-testid="medicine-search-loading" label="Đang tải dữ liệu…" />
        )}
        {!loading && error && (
          <p data-testid="medicine-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <TableEmptyState
            data-testid="medicine-search-empty"
            title={
              selectedJx !== ''
                ? `Không có thuốc nào mang mã dạng bào chế ${selectedJx}${searchedKeyword ? ` với từ khóa “${searchedKeyword}”` : ''}.`
                : 'Không tìm thấy thuốc nào với từ khóa đã nhập.'
            }
          />
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách thuốc" className="his-table-card rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng kết quả tra cứu thuốc (cuộn ngang)">
              <table className="w-full min-w-[900px] text-left text-sm">
                <caption className="sr-only">Kết quả tra cứu thuốc</caption>
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th scope="col" className="px-4 py-3 font-medium">Mã thuốc</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tên thuốc</th>
                    <th scope="col" className="px-4 py-3 font-medium">Quy cách</th>
                    <th scope="col" className="px-4 py-3 font-medium">Hàm lượng</th>
                    <th scope="col" className="px-4 py-3 font-medium">Đơn vị nhỏ</th>
                    <th scope="col" className="px-4 py-3 font-medium">Giá bán lẻ</th>
                    <th scope="col" className="px-4 py-3 font-medium">Dạng bào chế (mã jx)</th>
                    <th scope="col" className="px-4 py-3 font-medium">Nhà sản xuất (tên gốc)</th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.ypId ?? row.ypCode ?? row.ypmc}
                      className="border-b border-slate-100 last:border-0"
                      data-testid="medicine-search-row"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700"><CodeChip label={cell(row.ypCode)} /></td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.ypmc)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">{cell(row.ypgg)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{dose(row)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.zxdw)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.lsj, 'lsj')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700"><CodeChip label={cell(row.jx)} /></td>
                      <td className="break-words px-4 py-3 text-slate-700">{cell(row.ycmc)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link prefetch={false}
                          href={`/du-lieu-co-ban/danh-muc-thuoc/${encodeURIComponent(identityText(row.ypCode))}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end font-medium text-[#0A4D73] hover:underline"
                          data-testid="medicine-search-detail-link"
                          aria-label={`Xem chi tiết thuốc ${cell(row.ypmc)} (${identityText(row.ypCode)})`}
                        >
                          Xem chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-4 py-3">
              <nav aria-label="Phân trang thuốc" className="flex items-center gap-2">
                <AppButton type="button" id="medicine-search-prev" disabled={loading || page <= 1} aria-controls="medicine-search-results" onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <PaginationSummary page={page} totalPages={totalPages} />
                <AppButton
                  type="button"
                  id="medicine-search-next"
                  disabled={loading || page >= totalPages}
                  aria-controls="medicine-search-results"
                  onClick={() => gotoPage(page + 1)}
                >
                  Trang sau
                </AppButton>
              </nav>
            </div>
          </section>
        )}
        {!loading && !error && !searched && (
          <TableLoadingState data-testid="medicine-search-initial-loading" label="Đang tải danh sách thuốc…" />
        )}
      </div>

      <p className="text-xs text-slate-500">
        Nguồn: danh mục thuốc từ hệ thống gốc — chỉ đọc. Dạng bào chế chỉ có mã
        jx (không có tên dạng nên dropdown lọc và bảng đều hiện mã thô, không dịch mã thành tên).
        Chọn 1 mã để chỉ hiện thuốc có mã đó (lọc trên toàn bộ danh mục đã tải); chọn “Tất cả dạng
        bào chế” để xem đủ danh mục. Nhà sản xuất hiển thị đúng dữ liệu gốc (chưa dịch). Không có giá
        trúng thầu/BHYT — chỉ có giá bán lẻ (lsj) và giá bán buôn (pfj).
      </p>
    </div>
  );
}
