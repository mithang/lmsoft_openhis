'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import type { ChargeItemRow } from '@/lib/charge-items';
import { formatCellValue } from '@his-next/i18n';
import { selfPayKindLabel } from '@/lib/or-enum-labels';
import { firstNonEmptyText, isEmptyCellValue } from '@/lib/or-lookup';

function cell(v: unknown, key?: string): string {
  return formatCellValue(v, key);
}

/**
 * Danh mục hạng mục phí chung cho OR /mau-phi (dot-133 #146).
 * Bảng qua BFF /api/mau-phi ← WebAPI.Manage 8016 `GetChargeItemPage`
 * (app-token His.NextJS → API.Manage, mẫu HOSP dot-81/116). Tìm theo
 * tên/mã, phân trang server-side. Chỉ đọc; đủ 4 trạng thái loading /
 * không tìm thấy / lỗi / có dữ liệu. Tên hạng mục hiển thị đúng giá trị
 * gốc (demo còn tiếng Trung chưa dịch). Cùng sfxmCode có thể lặp nhiều
 * dòng (join nhiều dllx) — hiện trung thực, không gộp.
 * Giới hạn: chưa lọc theo nhóm thu phí như trang HOSP; đây là danh mục
 * chung, không phải mẫu phí mổ nội bộ OR.
 */
export function ChargeItemSearch() {
  const [keyword, setKeyword] = useState('');
  // dot-1933: từ khóa ĐÃ áp dụng tách khỏi ô nhập đang gõ dở — gotoPage
  // trước đây load(keyword.trim(), p) nên sửa từ khóa chưa bấm Tìm rồi
  // bấm Trang sau là nhảy trang 2 của từ khóa mới, lệch mẫu
  // appliedKeyword/appliedQ ở Users/Staff/DrugUsage.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [rows, setRows] = useState<ChargeItemRow[] | null>(null);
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
        `/api/mau-phi?keyword=${encodeURIComponent(kw)}&page=${p}&pageSize=20`,
      );
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: ChargeItemRow[];
        total?: number;
        page?: number;
        totalPages?: number;
      };
      if (seq !== seqRef.current) return;
      if (!res.ok || !json.ok || !Array.isArray(json.data)) {
        // dot-1634: error ''/toàn khoảng trắng qua ?? chặn fallback HTTP.
        setError(firstNonEmptyText(json.error, `Không tải được danh mục hạng mục phí (HTTP ${res.status})`));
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
    const kw = keyword.trim();
    setAppliedKeyword(kw);
    void load(kw, 1);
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
            Tìm hạng mục (tên / mã)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: So kham, 20240613"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm hạng mục phí"
            data-testid="charge-item-search-keyword"
          />
        </label>
        <AppButton type="submit" disabled={loading}>
          Tìm kiếm
        </AppButton>
      </form>

      <div data-testid="charge-item-search-board">
        {loading && <p data-testid="charge-item-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="charge-item-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <p data-testid="charge-item-search-empty">
            Không tìm thấy hạng mục phí nào với điều kiện đã nhập.
          </p>
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh mục hạng mục phí" className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-3 font-medium">Mã hạng mục</th>
                    <th className="px-4 py-3 font-medium">Tên hạng mục</th>
                    <th className="px-4 py-3 font-medium">Nhóm thu phí</th>
                    <th className="px-4 py-3 font-medium">Đơn vị</th>
                    <th className="px-4 py-3 font-medium">Đơn giá</th>
                    <th className="px-4 py-3 font-medium">Tự trả</th>
                    <th className="px-4 py-3 font-medium">Ngoại / nội trú</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={`${row.id ?? row.code ?? row.name}-${row.categoryName ?? ''}-${i}`}
                      className="border-b border-slate-100 last:border-0"
                      data-testid="charge-item-search-row"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.code)}</td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.name)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">
                        {cell(row.categoryCode)}
                        {!isEmptyCellValue(row.categoryName) ? ` — ${row.categoryName}` : ''}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.unit)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.price, 'price')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        Tính chất tự trả {selfPayKindLabel(row.selfPayKind)} · Tỷ lệ tự trả {cell(row.selfPayRatio)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{row.scopeLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
              <p className="text-sm text-slate-600" data-testid="charge-item-search-count">
                Tổng {total} hạng mục — trang {page}/{totalPages}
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
          <p className="text-sm text-slate-600">Đang tải danh mục hạng mục phí…</p>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Nguồn: danh mục phí từ hệ thống gốc — chỉ đọc. Tên hạng mục hiển thị
        đúng dữ liệu gốc (chưa dịch). Cùng một mã hạng mục có thể lặp nhiều dòng do join nhiều loại
        thu phí.
      </p>
    </div>
  );
}
