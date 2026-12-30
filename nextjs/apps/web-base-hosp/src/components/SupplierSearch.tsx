'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { identityText } from '@/lib/identity-text';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2654/2694 X-36
import {
  CodeChip,
  PaginationSummary,
  StatusBadge,
  TableEmptyState,
  TableLoadingState,
} from './PremiumDataTable'; // dot-3300 premium bảng/list

/** 1 nhà cung cấp thuốc — đúng 4 field HOSP.API `MedicineSupplier/Query` trả. */
export interface SupplierRow {
  gysId?: string | null;
  gysCode?: string | null;
  gysmc?: string | null;
  py?: string | null;
  [key: string]: unknown;
}

function cell(v: unknown): string {
  // dot-2050: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim, trắng -> —.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

/**
 * dot-2219 (partial-fix171, thay fallback dot-2106): spec .NET
 * MedicineSupplierController.Query ToList() -> FilterObjectProperty
 * list object (không SUCCESS+null/dòng rác) + BFF hosp-api
 * typedRows(SupplierSchema)/paginateSuppliers và route suppliers:
 * data mảng dòng object, total=all.length safe-integer >=0,
 * totalPages=max(1,ceil(total/pageSize)), page BFF kẹp
 * min(totalPages, trang đã xin), rows là lát cắt đúng trang đó
 * (rows.length=min(pageSize,max(0,total-(page-1)*pageSize))).
 * Lệch invariant -> null để UI báo lỗi tường minh, thay lọc lặng
 * dòng rác / Math.max nâng total / lùi total theo số dòng.
 * Rỗng thật total=0/rows=[]/page=1/totalPages=1 giữ nguyên;
 * field nullable trong dòng giữ nguyên. pageSize=10.
 */
export function supplierPageState(
  data: unknown,
  total: unknown,
  page: unknown,
  totalPages: unknown,
  requestedPage: unknown,
  pageSize = 10,
): { rows: SupplierRow[]; total: number; page: number; totalPages: number } | null {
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
  if (validPage !== Math.min(derivedPages, wanted)) return null;
  const expectedRows = Math.min(size, Math.max(0, validTotal - (validPage - 1) * size));
  if (data.length !== expectedRows) return null;
  if (totalPages !== derivedPages) return null;
  return { rows: data as SupplierRow[], total: validTotal, page: validPage, totalPages: derivedPages };
}

/**
 * Danh mục nhà cung cấp thuốc (dot-77 #70).
 * Bảng NCC qua BFF /api/hosp/suppliers ← HOSP.API 5333 `MedicineSupplier/Query`
 * (token GUID tài khoản dịch vụ). Tìm kiếm theo tên/mã/mã vần (đúng tham số gốc
 * `keyword` — khớp `gysmc/gysCode/py` phía API), phân trang BFF-side.
 * Chỉ đọc; đủ 4 trạng thái loading / không tìm thấy / lỗi / có dữ liệu.
 * API chỉ trả 4 field nên bảng KHÔNG có cột liên hệ/địa chỉ (ghi rõ dưới bảng,
 * không bịa); trạng thái luôn "Đang hoạt động" vì Query lọc sẵn `zt="1"`.
 * Tên NCC hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa dịch) — không tự dịch.
 */
export function SupplierSearch() {
  const [keyword, setKeyword] = useState('');
  // dot-1962: từ khoa đã ap dung (nút Tìm) tách khỏi draft;
  // chuyển trang dung applied, sửa o nhập chưa tìm không đổi lọc.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [rows, setRows] = useState<SupplierRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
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
          `/api/hosp/suppliers?keyword=${encodeURIComponent(kw)}&page=${wanted}&pageSize=10`,
        );
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          found?: boolean;
          data?: SupplierRow[];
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
              : `Không tải được danh sách nhà cung cấp (HTTP ${res.status})`,
          );
          setRows(null);
        } else {
          const pageState = supplierPageState(json.data, json.total, json.page, json.totalPages, wanted);
          if (pageState === null) {
            // dot-2219: payload lệch invariant BFF/.NET -> lỗi tường minh.
            setError('Dữ liệu nhà cung cấp không đúng định dạng, vui lòng thử lại');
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
    focusArmedRef.current = false;
    setAppliedKeyword(keyword.trim());
    void load(keyword.trim(), 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    pendingFocusRef.current = true;
    focusTargetRef.current =
      p > page
        ? { id: 'supplier-search-next', fallbackId: 'supplier-search-prev' }
        : { id: 'supplier-search-prev', fallbackId: 'supplier-search-next' };
    focusArmedRef.current = false;
    void load(appliedKeyword, p);
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      <form
        role="search"
        aria-label="Tìm nhà cung cấp"
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm nhà cung cấp (tên / mã / mã vần)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: skyy, 00000032, hoặc tên nhà cung cấp"
            className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm nhà cung cấp"
            data-testid="supplier-search-keyword"
          />
        </label>
        <AppButton type="submit" disabled={loading} aria-controls="supplier-search-results">
          Tìm kiếm
        </AppButton>
      </form>

      <div
        id="supplier-search-results"
        ref={resultsRef}
        role="region"
        aria-label="Kết quả tra cứu nhà cung cấp"
        tabIndex={-1}
        data-testid="supplier-search-board"
      >
        {/* dot-2694 X-36: nhãn đếm aria-live bền vững 3 trạng thái
            (loading/lỗi/rỗng-thật), không unmount theo section rows>0. */}
        <p className="his-table-count mb-3" data-testid="supplier-search-count" aria-live="polite">
          {pagedCountStateLabel({
            loading: loading || !searched,
            error: error ?? '',
            total: searched && !error ? total : null,
            unit: 'nhà cung cấp',
            page,
            totalPages: searched && !error ? totalPages : null,
          })}
        </p>
        {loading && (
          <TableLoadingState data-testid="supplier-search-loading" label="Đang tải dữ liệu…" />
        )}
        {!loading && error && (
          <p data-testid="supplier-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <TableEmptyState
            data-testid="supplier-search-empty"
            title="Không tìm thấy nhà cung cấp nào với từ khóa đã nhập."
          />
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách nhà cung cấp" className="his-table-card rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng kết quả tra cứu nhà cung cấp (cuộn ngang)">
              <table className="w-full min-w-[560px] text-left text-sm">
                <caption className="sr-only">Kết quả tra cứu nhà cung cấp</caption>
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th scope="col" className="px-4 py-3 font-medium">Tên nhà cung cấp</th>
                    <th scope="col" className="px-4 py-3 font-medium">Mã NCC</th>
                    <th scope="col" className="px-4 py-3 font-medium">Mã đầu chữ</th>
                    <th scope="col" className="px-4 py-3 font-medium">Trạng thái</th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.gysId ?? row.gysCode ?? row.gysmc}
                      className="border-b border-slate-100 last:border-0"
                      data-testid="supplier-search-row"
                    >
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.gysmc)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700"><CodeChip label={cell(row.gysCode)} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.py)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700"><StatusBadge label="Đang hoạt động" /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link prefetch={false}
                          href={`/du-lieu-co-ban/nha-cung-cap-thuoc/${encodeURIComponent(identityText(row.gysCode))}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end font-medium text-[#003087] hover:underline"
                          data-testid="supplier-search-detail-link"
                          aria-label={`Xem chi tiết nhà cung cấp ${cell(row.gysmc)} (${identityText(row.gysCode)})`}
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
              <nav aria-label="Phân trang nhà cung cấp thuốc" className="flex items-center gap-2">
                <AppButton type="button" id="supplier-search-prev" disabled={loading || page <= 1} aria-controls="supplier-search-results" onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <PaginationSummary page={page} totalPages={totalPages} />
                <AppButton
                  type="button"
                  id="supplier-search-next"
                  disabled={loading || page >= totalPages}
                  aria-controls="supplier-search-results"
                  onClick={() => gotoPage(page + 1)}
                >
                  Trang sau
                </AppButton>
              </nav>
            </div>
          </section>
        )}
        {!loading && !error && !searched && (
          <TableLoadingState data-testid="supplier-search-initial-loading" label="Đang tải danh sách nhà cung cấp…" />
        )}
      </div>

      <p className="text-xs text-slate-500">
        Nguồn: API gốc 5333 POST api/MedicineSupplier/Query — chỉ trả tên, mã, mã vần (gysId, gysCode, gysmc,
        py); không có thông tin liên hệ/địa chỉ. Trạng thái luôn “Đang hoạt động” vì điểm cuối chỉ trả nhà
        cung cấp còn hiệu lực. Tên nhà cung cấp hiển thị đúng dữ liệu gốc (chưa dịch).
      </p>
    </div>
  );
}
