'use client';

import { bffCount, bffErrorText, bffObjectRows } from '@/lib/bff-envelope';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import type { ChargeItem } from '@/lib/manage-api';
import { mzzybzLabel } from '@/lib/manage-api';
import { formatCountVi, formatDecimalVi, formatVND } from '@/lib/money';

function cell(v: unknown): string {
  // dot-1575: bản sao cell cũ String(v) hiện "[object Object]"/"1,2"/
  // "true"/ô trống (toàn khoảng trắng)/"Infinity". Chuỗi thật + số hữu
  // hạn (mã) giữ nguyên, bool Có/Không, còn lại -> '—'.
  // dot-1920: chuỗi đệm quanh (CHAR) trim như formatTextValue dot-1909
  // — ô mã/tên/đơn vị dòng thô bffObjectRows, đệm quanh không có nghĩa.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

const PAGE_SIZE = 20;

/**
 * Danh mục phí / giá dịch vụ (dot-116 #128) — bảng chỉ-đọc qua BFF
 * /api/danh-muc/phi ← WebAPI.Manage 8016 `GetChargeItemPage`
 * (app-token His.NextJS → API.Manage). Danh mục demo rất lớn
 * (total 23949) nên phân trang + tìm kiếm đều ở server, mỗi lần chỉ
 * tải 20 dòng. Cùng mã phí có thể lặp nhiều dòng do join `dllx` —
 * hiển thị trung thực từng dòng kèm cột "Loại đại loại (dllx)",
 * không tự khử trùng. Tên khoản phí còn tiếng Trung hiển thị nguyên
 * văn, không tự dịch. Chỉ đọc — thêm/sửa giá chờ quyết ghi #1.
 */
export function ChargeItemCatalog() {
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [rows, setRows] = useState<ChargeItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async (kw: string, p: number) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/danh-muc/phi?keyword=${encodeURIComponent(kw)}&page=${p}&pageSize=${PAGE_SIZE}`,
      );
      // dot-1764: envelope unknown + guard/bffCount/bffObjectRows.
      const json = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        data?: unknown;
        total?: unknown;
        page?: unknown;
        totalPages?: unknown;
      } | null;
      if (seq !== seqRef.current) return;
      if (!res.ok || json?.ok !== true || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, `Không tải được danh mục phí (HTTP ${res.status})`));
        setRows(null);
      } else {
        const rows = bffObjectRows<ChargeItem>(json.data);
        setRows(rows);
        setTotal(bffCount(json.total, rows.length));
        setPage(Math.max(1, bffCount(json.page, p)));
        setTotalPages(Math.max(1, bffCount(json.totalPages, 1)));
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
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
    setSearchedKeyword(kw);
    void load(kw, 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page || loading) return;
    void load(searchedKeyword, p);
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm khoản phí (tên / mã)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: 20240613"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm khoản phí"
            data-testid="charge-search-keyword"
          />
        </label>
        <AppButton type="submit" disabled={loading}>
          Tìm kiếm
        </AppButton>
      </form>

      {loading && rows === null && <p className="text-sm text-slate-600">Đang tải danh mục phí…</p>}
      {error && (
        <p data-testid="charge-error" role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      {!error && rows !== null && (
        <>
          <p data-testid="charge-total" className="text-sm text-slate-600">
            Tổng {formatCountVi(total)} dòng khoản phí
            {searchedKeyword ? ` khớp “${searchedKeyword}”` : ''} — trang {formatCountVi(page)}/
            {formatCountVi(totalPages)} ({PAGE_SIZE} dòng/trang, phân trang phía máy chủ)
          </p>
          {rows.length === 0 ? (
            <p data-testid="charge-empty" className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
              Không có khoản phí nào khớp từ khóa.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="min-w-full text-left text-sm" data-testid="charge-table">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Mã phí</th>
                    <th className="px-3 py-2 font-semibold">Tên khoản phí</th>
                    <th className="px-3 py-2 font-semibold">Đơn vị</th>
                    <th className="px-3 py-2 font-semibold">Đơn giá</th>
                    <th className="px-3 py-2 font-semibold">Loại đại loại</th>
                    <th className="px-3 py-2 font-semibold">Ngoại / nội trú</th>
                    <th className="px-3 py-2 font-semibold">Mã BHYT</th>
                    <th className="px-3 py-2 font-semibold">Tỉ lệ tự trả</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={`${r.sfxmCode ?? 'phi'}-${r.dllx ?? ''}-${i}`} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-slate-900">{cell(r.sfxmCode)}</td>
                      <td className="px-3 py-2">{cell(r.sfxmmc)}</td>
                      <td className="px-3 py-2">{cell(r.dw)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{formatVND(r.dj)}</td>
                      <td className="px-3 py-2">{cell(r.dllx)}</td>
                      <td className="px-3 py-2">{mzzybzLabel(r.mzzybz)}</td>
                      <td className="px-3 py-2 break-all">{cell(r.ybdm)}</td>
                      <td className="px-3 py-2">
                        {r.zfbl === null || r.zfbl === undefined ? '—' : formatDecimalVi(r.zfbl, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <AppButton type="button" disabled={loading || page <= 1} onClick={() => gotoPage(page - 1)}>
              Trang trước
            </AppButton>
            <span className="text-sm text-slate-600" data-testid="charge-page-info">
              Trang {formatCountVi(page)} / {formatCountVi(totalPages)}
            </span>
            <AppButton type="button" disabled={loading || page >= totalPages} onClick={() => gotoPage(page + 1)}>
              Trang sau
            </AppButton>
          </div>
        </>
      )}
    </div>
  );
}
