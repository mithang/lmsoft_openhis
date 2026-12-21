'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { identityText } from '@/lib/identity-text';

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
 * dot-2106 (partial-fix61): total/page/totalPages trần còn sót mẫu
 * dot-2104/2105 — Infinity (JSON 1e999)/âm/lẻ/chuỗi/1e21 thành phân
 * trang giả, dòng null/số/chuỗi/mảng lồng crash render.
 * BFF total int>=0 + totalPages = ceil(total/pageSize) nên total chỉ
 * nhận safe-integer >=0 (còn lại lùi số dòng object thật, khi đó mới
 * tin totalPages safe-integer >=1), totalPages suy lại từ total thật,
 * page kẹp [1, totalPages], hỏng lùi trang đã xin. pageSize=10.
 */
export function supplierPageState(
  data: unknown,
  total: unknown,
  page: unknown,
  totalPages: unknown,
  requestedPage: unknown,
  pageSize = 10,
): { rows: SupplierRow[]; total: number; page: number; totalPages: number } {
  const rows = Array.isArray(data)
    ? data.filter(
        (r): r is SupplierRow => !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(pageSize, 1) ?? 10;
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
  // dot-1962: tu khoa da ap dung (nut Tim) tach khoi draft;
  // chuyen trang dung applied, sua o nhap chua tim khong doi loc.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [rows, setRows] = useState<SupplierRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);

  const load = useCallback(async (kw: string, p: number) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/hosp/suppliers?keyword=${encodeURIComponent(kw)}&page=${p}&pageSize=10`,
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
        const pageState = supplierPageState(json.data, json.total, json.page, json.totalPages, p);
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

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedKeyword(keyword.trim());
    void load(keyword.trim(), 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    void load(appliedKeyword, p);
  }

  return (
    <div className="space-y-4">
      <form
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
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm nhà cung cấp"
            data-testid="supplier-search-keyword"
          />
        </label>
        <AppButton type="submit" disabled={loading}>
          Tìm kiếm
        </AppButton>
      </form>

      <div data-testid="supplier-search-board">
        {loading && <p data-testid="supplier-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="supplier-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <p data-testid="supplier-search-empty">
            Không tìm thấy nhà cung cấp nào với từ khóa đã nhập.
          </p>
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách nhà cung cấp" className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-3 font-medium">Tên nhà cung cấp</th>
                    <th className="px-4 py-3 font-medium">Mã NCC</th>
                    <th className="px-4 py-3 font-medium">Mã đầu chữ</th>
                    <th className="px-4 py-3 font-medium">Trạng thái</th>
                    <th className="px-4 py-3 font-medium">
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
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.gysCode)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.py)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">Đang hoạt động</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link prefetch={false}
                          href={`/du-lieu-co-ban/nha-cung-cap-thuoc/${encodeURIComponent(identityText(row.gysCode))}`}
                          className="font-medium text-teal-700 hover:underline"
                          data-testid="supplier-search-detail-link"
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
              <p className="text-sm text-slate-600" data-testid="supplier-search-count">
                Tổng {total} nhà cung cấp — trang {page}/{totalPages}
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
          <p className="text-sm text-slate-600">Đang tải danh sách nhà cung cấp…</p>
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
