'use client';

import { bffErrorText, bffObjectRows } from '@/lib/bff-envelope';
import { useEffect, useMemo, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import type { Department } from '@/lib/admin-ops';
import { flagLabel, searchDepartments } from '@/lib/catalog';
import { mzzybzLabel } from '@/lib/manage-api';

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

/**
 * Danh mục khoa/phòng (dot-116 #128) — bảng chỉ-đọc qua BFF
 * /api/danh-muc/khoa ← BaseAPI 7001 `GetsysDepartList` (app-token
 * His.NextJS → HIS.BaseAPI, BFF đã lọc theo tổ chức của user).
 * Tìm kiếm client-side theo mã/tên/mã vần/mã BHYT (không cần gõ dấu).
 * Chỉ đọc — thêm/sửa khoa chờ quyết mở khóa ghi #1, không nút giả.
 * Đủ 4 trạng thái loading / rỗng / lỗi / có dữ liệu.
 */
export function DepartmentCatalog() {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<Department[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/danh-muc/khoa');
        // dot-1764: envelope unknown + guard runtime, không cast thẳng.
        const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; data?: unknown } | null;
        if (cancelled) return;
        if (!res.ok || json?.ok !== true || !Array.isArray(json.data)) {
          setError(bffErrorText(json?.error, `Không tải được danh mục khoa (HTTP ${res.status})`));
          setRows(null);
        } else {
          setRows(bffObjectRows<Department>(json.data));
        }
      } catch {
        if (!cancelled) {
          setError('Không kết nối được máy chủ, vui lòng thử lại');
          setRows(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => (rows ? searchDepartments(rows, keyword) : []), [rows, keyword]);

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm khoa (mã / tên / mã vần / mã BHYT)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: KS01, Khoa Noi, NK, A04"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm khoa"
            data-testid="department-search-keyword"
          />
        </label>
        {/* dot-1825: tu khoa toan khoang trang khong loc gi (foldVi trim)
            nen khong hien nut Xoa tim kiem gia. */}
        {keyword.trim() && (
          <AppButton type="button" onClick={() => setKeyword('')}>
            Xóa tìm kiếm
          </AppButton>
        )}
      </form>

      {loading && <p className="text-sm text-slate-600">Đang tải danh mục khoa…</p>}
      {error && (
        <p data-testid="department-error" role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      {!loading && !error && rows !== null && (
        <>
          <p data-testid="department-total" className="text-sm text-slate-600">
            {keyword.trim()
              ? `Tìm thấy ${visible.length} / ${rows.length} khoa/phòng của tổ chức`
              : `Tổng ${rows.length} khoa/phòng của tổ chức`}
          </p>
          {visible.length === 0 ? (
            <p data-testid="department-empty" className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
              {rows.length === 0
                ? 'Tổ chức của bạn chưa có khoa/phòng nào trong danh mục.'
                : 'Không có khoa/phòng nào khớp từ khóa.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="min-w-full text-left text-sm" data-testid="department-table">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Mã khoa</th>
                    <th className="px-3 py-2 font-semibold">Tên khoa / phòng</th>
                    <th className="px-3 py-2 font-semibold">Mã BHYT</th>
                    <th className="px-3 py-2 font-semibold">Ngoại / nội trú</th>
                    <th className="px-3 py-2 font-semibold">Khoa thực hiện</th>
                    <th className="px-3 py-2 font-semibold">Khoa điều trị</th>
                    <th className="px-3 py-2 font-semibold">Cấp cứu</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r, i) => (
                    <tr key={`${r.code ?? 'khoa'}-${i}`} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-slate-900">{cell(r.code)}</td>
                      <td className="px-3 py-2">{cell(r.name)}</td>
                      <td className="px-3 py-2">{cell(r.ybksbm)}</td>
                      <td className="px-3 py-2">
                        {mzzybzLabel(typeof r.mzzybz === 'string' ? r.mzzybz : typeof r.mzzybz === 'number' && Number.isFinite(r.mzzybz) ? String(r.mzzybz) : null)}
                      </td>
                      <td className="px-3 py-2">{flagLabel(r.zxks)}</td>
                      <td className="px-3 py-2">{flagLabel(r.zlks)}</td>
                      <td className="px-3 py-2">{flagLabel(r.yjbz)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
