'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CATALOG_CONFIG, CATALOG_KINDS, cellText, type CatalogKind } from '@/lib/common-catalog';

const PAGE_SIZE = 15;

interface CatalogResponse {
  ok: boolean;
  error?: string;
  data?: Record<string, unknown>[];
  total?: number;
  count?: number;
  upstreamTotal?: number;
  treeTotal?: number;
  source?: { endpoint: string };
}

/**
 * dot-2108 (partial-fix63): catalog nhận total/data/upstreamTotal/
 * treeTotal/error trần — total Infinity/1e21/lẻ/âm thành tổng/trang
 * giả (Trang sau không khóa), dòng null crash row[field], số phụ
 * object crash render, error trắng/object chặn fallback (mẫu
 * dot-2104..2107). Chỉ số nguyên an toàn mới thật; total nâng bằng
 * số dòng object thật, số phụ hỏng bỏ hẳn thay vì hiện giả.
 */
export function catalogListState(json: unknown): {
  rows: Record<string, unknown>[];
  total: number;
  upstreamTotal?: number;
  treeTotal?: number;
  error: string | null;
} {
  const d = (json && typeof json === 'object' && !Array.isArray(json) ? json : {}) as {
    ok?: unknown; error?: unknown; data?: unknown; total?: unknown;
    upstreamTotal?: unknown; treeTotal?: unknown;
  };
  const rows = Array.isArray(d.data)
    ? d.data.filter(
        (r): r is Record<string, unknown> =>
          !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const safeCount = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : undefined;
  const total = safeCount(d.total);
  return {
    rows,
    total: total !== undefined ? Math.max(total, rows.length) : rows.length,
    upstreamTotal: safeCount(d.upstreamTotal),
    treeTotal: safeCount(d.treeTotal),
    error:
      d.ok === true
        ? null
        : typeof d.error === 'string' && d.error.trim()
          ? d.error.trim()
          : 'Không tải được danh mục',
  };
}

/**
 * Danh mục dùng chung EMR chỉ-đọc (dot-120 #132) — dữ liệu thật qua BFF
 * /api/danh-muc (BaseAPI catalog + API.Manage). Hub: tab 9 danh mục; trang
 * con: khóa 1 loại qua prop fixedKind. Tìm kiếm + phân trang server-side,
 * bảng cuộn ngang trong khung để không tràn trang ở mobile. Không nút ghi.
 */
export function CommonCatalog({ fixedKind }: { fixedKind?: CatalogKind }) {
  const [kind, setKind] = useState<CatalogKind>(fixedKind ?? 'khoa');
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async (k: CatalogKind, kw: string, p: number) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ kind: k, keyword: kw, page: String(p), pageSize: String(PAGE_SIZE) });
      const r = await fetch(`/api/danh-muc?${qs}`);
      const json = (await r.json().catch(() => null)) as CatalogResponse | null;
      if (seq !== seqRef.current) return;
      const state = catalogListState(json);
      if (state.error) {
        setError(state.error);
        setRes(null);
      } else {
        setRes({
          ok: true,
          data: state.rows,
          total: state.total,
          upstreamTotal: state.upstreamTotal,
          treeTotal: state.treeTotal,
        });
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRes(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(kind, applied, page);
  }, [kind, applied, page, load]);

  const config = CATALOG_CONFIG[kind];
  const total = res?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mt-4">
      {!fixedKind ? (
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Loại danh mục">
          {CATALOG_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              data-testid={`danh-muc-tab-${k}`}
              onClick={() => {
                setKind(k);
                setPage(1);
                setKeyword('');
                setApplied('');
              }}
              className={`min-h-[44px] rounded-md px-3 py-2 text-sm font-medium ${
                kind === k ? 'bg-teal-700 text-white' : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100'
              }`}
            >
              {CATALOG_CONFIG[k].label}
            </button>
          ))}
        </div>
      ) : null}

      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(keyword.trim());
        }}
      >
        <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-sm text-slate-700">
          Tìm kiếm trong {config.label.toLowerCase()} (mã hoặc tên)
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            data-testid="danh-muc-keyword"
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            placeholder="Nhập mã hoặc tên…"
          />
        </label>
        <button
          type="submit"
          data-testid="danh-muc-search"
          className="min-h-[44px] rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Tìm
        </button>
      </form>

      {config.note ? <p className="mt-2 text-sm text-slate-600">{config.note}</p> : null}
      <p className="mt-1 text-xs text-slate-500">
        Nguồn: {config.source} · chỉ đọc
        {res?.upstreamTotal !== undefined ? ` · hệ thống gốc ${res.upstreamTotal} dòng, đã lọc theo cơ sở` : ''}
        {res?.treeTotal !== undefined ? ` · cây loại bệnh án ${res.treeTotal} nút` : ''}
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-slate-600" data-testid="danh-muc-loading">
          Đang tải danh mục…
        </p>
      ) : error ? (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" data-testid="danh-muc-error">
          {error}
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-700" data-testid="danh-muc-total">
            Tổng {total} mục{applied ? ` khớp “${applied}”` : ''} · trang {page}/{totalPages}
          </p>
          <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200">
            <table className="min-w-full bg-white text-left text-sm" data-testid="danh-muc-table">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {config.columns.map((c) => (
                    <th key={c.field} className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(res?.data ?? []).map((row, i) => (
                  <tr key={i} className="border-b border-slate-100 last:border-0">
                    {config.columns.map((c) => (
                      <td key={c.field} className="whitespace-nowrap px-3 py-2 text-slate-800">
                        {cellText(row[c.field], c.field)}
                      </td>
                    ))}
                  </tr>
                ))}
                {(res?.data ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={config.columns.length} className="px-3 py-4 text-center text-slate-500">
                      Không có mục nào khớp.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              data-testid="danh-muc-prev"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              Trang trước
            </button>
            <button
              type="button"
              data-testid="danh-muc-next"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </div>
  );
}
