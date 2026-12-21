'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';

type DiagnoseRow = { ZDDM?: string | null; ZDMC?: string | null; ZDDM_ICD10?: string | null };
type PageData = { data: DiagnoseRow[]; total: number; count: number };

function cell(v: unknown): string {
  // dot-2107: field object/mảng/bool từng qua cell() thành React child
  // crash; số hữu hạn hiện nguyên, chuỗi trắng là trống.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '—';
}

/**
 * dot-2107 (partial-fix62): total/count trần còn sót mẫu dot-2104..2106 —
 * Infinity (JSON 1e999)/âm/lẻ/chuỗi/1e21 thành tổng/trang giả (nút Trang
 * sau không bao giờ khóa), dòng null/số/chuỗi/mảng lồng crash render.
 * BFF paginateDiagnose: total = rows.length, count = data.length nên chỉ
 * nhận safe-integer >=0; total hỏng lùi số dòng object thật, total nhỏ
 * hơn dòng thật nâng bằng số dòng, count kẹp [0, rows] hỏng lùi rows.
 */
export function diagnosePageState(
  data: unknown,
  total: unknown,
  count: unknown,
): PageData {
  const rows = Array.isArray(data)
    ? data.filter(
        (r): r is DiagnoseRow => !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const safeInt = (v: unknown): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
  const validTotal = safeInt(total);
  const validCount = safeInt(count);
  return {
    data: rows,
    total: validTotal !== null ? Math.max(validTotal, rows.length) : rows.length,
    count: validCount !== null ? Math.min(validCount, rows.length) : rows.length,
  };
}

/**
 * Tra cứu danh mục chẩn đoán chỉ-đọc — dot-119 #131 (mẫu CIS DictionaryLookup
 * dot-72/102). Ô tìm kiếm lớn + bảng phân trang server-side qua BFF
 * GET /api/danh-muc/chan-doan: trình duyệt chỉ nhận pageSize dòng/trang,
 * KHÔNG BAO GIỜ nhận full list 37781 dòng (BFF cache 60s, lọc + phân trang
 * ở server). Không nút thêm/sửa/xóa — ghi chờ quyết #1.
 */
export function DiagnoseLookup({ pageSize = 15 }: { pageSize?: number }) {
  const [keyword, setKeyword] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(
    async (q: string, p: number) => {
      const seq = ++seqRef.current;
      const isLatest = () => seq === seqRef.current;
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          page: String(p),
          pageSize: String(pageSize),
          ...(q ? { keyword: q } : {}),
        });
        const res = await fetch(`/api/danh-muc/chan-doan?${qs}`);
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          data?: DiagnoseRow[];
          total?: number;
          count?: number;
        };
        if (!isLatest()) return;
        if (!res.ok || json.ok !== true || !Array.isArray(json.data)) {
          // dot-2107: error ''/trắng/object qua ?? chặn fallback HTTP
          // hoặc hiện '[object Object]'.
          setError(
            typeof json.error === 'string' && json.error.trim()
              ? json.error.trim()
              : `Không tải được dữ liệu (HTTP ${res.status})`,
          );
          setResult(null);
        } else {
          setResult(diagnosePageState(json.data, json.total, json.count));
        }
      } catch {
        if (!isLatest()) return;
        setError('Không kết nối được máy chủ, vui lòng thử lại');
        setResult(null);
      } finally {
        if (isLatest()) setLoading(false);
      }
    },
    [pageSize],
  );

  useEffect(() => {
    void load(appliedQ, page);
  }, [appliedQ, page, load]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedQ(keyword.trim());
    setPage(1);
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / pageSize)) : 1;

  return (
    <div className="space-y-6">
      <form
        onSubmit={onSearch}
        className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
        role="search"
        aria-label="Tìm kiếm chẩn đoán"
      >
        <label htmlFor="chan-doan-search-input" className="mb-2 block text-base font-medium text-slate-700">
          Tìm theo mã hoặc tên chẩn đoán
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="chan-doan-search-input"
            data-testid="chan-doan-search-input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: A00, hoặc tên chẩn đoán"
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-4 py-3 text-lg"
            aria-label="Từ khóa tìm kiếm (mã hoặc tên chẩn đoán)"
          />
          <AppButton type="submit" data-testid="chan-doan-search-button">
            Tìm kiếm
          </AppButton>
        </div>
      </form>

      <section aria-label="Kết quả tra cứu chẩn đoán">
        <p className="text-sm text-slate-600" data-testid="chan-doan-total">
          {loading
            ? 'Đang tải dữ liệu…'
            : result
              ? `Tổng ${result.total} dòng${appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''} — trang ${page} / ${totalPages}`
              : 'Chưa tải được dữ liệu'}
        </p>

        <div data-testid="chan-doan-board" className="mt-3">
          {loading && <p data-testid="chan-doan-loading">Đang tải dữ liệu…</p>}
          {!loading && error && (
            <p data-testid="chan-doan-error" role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {!loading && !error && result && result.data.length === 0 && (
            <p data-testid="chan-doan-empty">Không tìm thấy chẩn đoán nào khớp điều kiện tìm kiếm.</p>
          )}
          {!loading && !error && result && result.data.length > 0 && (
            <>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <AppTable
                  caption="Danh mục chẩn đoán"
                  rows={result.data}
                  getRowKey={(_, i) => String(i)}
                  columns={[
                    {
                      key: 'ZDDM',
                      header: 'Mã chẩn đoán',
                      render: (row: DiagnoseRow) => <span data-testid="chan-doan-row">{cell(row.ZDDM)}</span>,
                    },
                    { key: 'ZDMC', header: 'Tên chẩn đoán', render: (row: DiagnoseRow) => cell(row.ZDMC) },
                    {
                      key: 'ZDDM_ICD10',
                      header: 'Mã ICD-10 gốc',
                      render: (row: DiagnoseRow) => cell(row.ZDDM_ICD10),
                    },
                  ]}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  data-testid="chan-doan-prev"
                >
                  Trang trước
                </AppButton>
                <span data-testid="chan-doan-pageinfo">
                  Trang {page} / {totalPages}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  data-testid="chan-doan-next"
                >
                  Trang sau
                </AppButton>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
