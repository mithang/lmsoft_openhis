'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';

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

function cell(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
}

function dose(row: MedicineRow): string {
  if (row.jl === null || row.jl === undefined) return '—';
  return `${row.jl}${row.jldw ? ` ${row.jldw}` : ''}`;
}

/**
 * Danh mục thuốc (dot-81 #81).
 * Bảng thuốc qua BFF /api/danh-muc/thuoc ← WebAPI.Manage 8016 `GetMedicinePage`
 * (app-token PDS → API.Manage). Tìm theo tên/mã (keyword khớp ypCode hoặc
 * ypmc.Contains phía API), phân trang server-side. Chỉ đọc; đủ 4 trạng thái
 * loading / không tìm thấy / lỗi / có dữ liệu.
 * Dạng bào chế chỉ có mã `jx` — bảng hiện mã, KHÔNG dịch mã thành tên.
 * Nhà sản xuất `ycmc` hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa dịch).
 */
export function MedicineSearch() {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<MedicineRow[] | null>(null);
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
      if (!res.ok || !json.ok || !Array.isArray(json.data)) {
        setError(json.error ?? `Không tải được danh sách thuốc (HTTP ${res.status})`);
        setRows(null);
      } else {
        setRows(json.data);
        setTotal(json.total ?? json.data.length);
        setPage(json.page ?? p);
        setTotalPages(json.totalPages ?? 1);
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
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
    void load(keyword.trim(), 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    void load(keyword.trim(), p);
  }

  return (
    <div className="space-y-4">
      <form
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
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm thuốc"
            data-testid="medicine-search-keyword"
          />
        </label>
        <AppButton type="submit" disabled={loading}>
          Tìm kiếm
        </AppButton>
      </form>

      <div data-testid="medicine-search-board">
        {loading && <p data-testid="medicine-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="medicine-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <p data-testid="medicine-search-empty">Không tìm thấy thuốc nào với từ khóa đã nhập.</p>
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách thuốc" className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-3 font-medium">Mã thuốc</th>
                    <th className="px-4 py-3 font-medium">Tên thuốc</th>
                    <th className="px-4 py-3 font-medium">Quy cách</th>
                    <th className="px-4 py-3 font-medium">Hàm lượng</th>
                    <th className="px-4 py-3 font-medium">Đơn vị nhỏ</th>
                    <th className="px-4 py-3 font-medium">Giá bán lẻ</th>
                    <th className="px-4 py-3 font-medium">Dạng bào chế (mã jx)</th>
                    <th className="px-4 py-3 font-medium">Nhà sản xuất (tên gốc)</th>
                    <th className="px-4 py-3 font-medium">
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
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.ypCode)}</td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.ypmc)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">{cell(row.ypgg)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{dose(row)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.zxdw)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.lsj)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.jx)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">{cell(row.ycmc)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/du-lieu-co-ban/danh-muc-thuoc/${encodeURIComponent(String(row.ypCode ?? ''))}`}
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
                Tổng {total} thuốc — trang {page}/{totalPages}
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
        Nguồn: WebAPI.Manage 8016 POST api/BaseData/GetMedicinePage — chỉ đọc. Dạng bào chế chỉ có mã
        jx (không có tên dạng nên bảng hiện mã, không dịch mã thành tên). Nhà sản xuất hiển thị đúng dữ
        liệu gốc (chưa dịch). Không có giá trúng thầu/BHYT — chỉ có giá bán lẻ (lsj) và giá bán buôn (pfj).
      </p>
    </div>
  );
}
