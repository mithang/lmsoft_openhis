'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { errorText } from '@/lib/identity-text';
import { diagnosePageState, type DiagnosePage, type DiagnoseRow } from '@/lib/diagnose-page';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2694 X-36

function cell(v: unknown): string {
  // dot-2107: field object/mảng/bool từng qua cell() thành React child
  // crash; số hữu hạn hiện nguyên, chuỗi trắng là trống.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '—';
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
  const [result, setResult] = useState<DiagnosePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  // dot-2724 (review132 X-21): board kết quả là landmark đích
  // aria-controls của submit/phân trang + đích trả focus khi
  // nút phân trang đang focus unmount lúc tải làm focus rơi BODY.
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);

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
        const json: unknown = await res.json().catch(() => null);
        if (!isLatest()) return;
        // dot-2184: payload lệch spec paginateDiagnose/HisDiagnoseSchema
        // (dòng rác, total/count hỏng hoặc không khớp slice) -> lỗi
        // tường minh, không lọc lặng/lùi tổng như dot-2107. Rỗng thật
        // và trang vượt cuối vẫn hợp lệ (lib/diagnose-page.ts).
        const parsed = res.ok ? diagnosePageState(json, p, pageSize) : null;
        if (!parsed) {
          const serverError =
            json && typeof json === 'object' && !Array.isArray(json)
              ? (json as { error?: unknown }).error
              : undefined;
          setError(
            errorText(
              serverError,
              res.ok
                ? 'Dữ liệu chẩn đoán trả về không đúng định dạng'
                : `Không tải được dữ liệu (HTTP ${res.status})`,
            ),
          );
          setResult(null);
        } else {
          // dot-2651 X-36: dữ liệu thu hẹp khi ở trang cuối ->
          // kẹp về trang cuối thật + effect tải lại, không hiện
          // nhãn "trang 2/1" + rỗng giả (mẫu dot-2648).
          const clamped = clampedPagedPage(p, Math.ceil(parsed.total / pageSize));
          if (clamped < p) {
            setPage(clamped);
            return;
          }
          setResult(parsed);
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

  // dot-2724 (review132 X-21): chỉ trả focus về board khi đã
  // rơi về BODY sau tìm/đổi trang — không cướp focus nếu người
  // dùng đã tab đi nơi khác (submit còn mounted giữ focus),
  // không chạy ở tải đầu.
  useEffect(() => {
    if (loading || !pendingFocusRef.current) return;
    pendingFocusRef.current = false;
    if (document.activeElement === document.body) {
      resultsRef.current?.focus();
    }
  }, [loading, page, result]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    pendingFocusRef.current = true;
    setAppliedQ(keyword.trim());
    setPage(1);
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / pageSize)) : 1;

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    pendingFocusRef.current = true;
    setPage(p);
  }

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
          <AppButton type="submit" data-testid="chan-doan-search-button" aria-controls="chan-doan-results">
            Tìm kiếm
          </AppButton>
        </div>
      </form>

      {/* dot-2724 X-21: nhãn landmark chuyển xuống board để
          không có 2 region cùng tên lồng nhau. */}
      <section>
        {/* dot-2694 X-36: nhãn đếm 3 trạng thái dùng chung — lỗi
            không còn mơ hồ "Chưa tải được", hậu tố từ khóa chỉ khi
            đã tải thành công. */}
        <p className="text-sm text-slate-600" data-testid="chan-doan-total" aria-live="polite">
          {pagedCountStateLabel({
            loading,
            error: error ?? '',
            total: result?.total ?? null,
            unit:
              appliedQ && result && !loading && !error
                ? `dòng — khớp từ khóa “${appliedQ}”`
                : 'dòng',
            page,
            totalPages: result ? totalPages : null,
          })}
        </p>

        <div
          id="chan-doan-results"
          ref={resultsRef}
          role="region"
          aria-label="Kết quả tra cứu chẩn đoán"
          tabIndex={-1}
          data-testid="chan-doan-board"
          className="mt-3"
        >
          {loading && <p role="status" data-testid="chan-doan-loading">Đang tải dữ liệu…</p>}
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
              <div className="overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} role="region" aria-label="Bảng Danh mục chẩn đoán (cuộn ngang)">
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
              <nav aria-label="Phân trang kết quả tra cứu chẩn đoán" className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={loading || page <= 1}
                  aria-controls="chan-doan-results"
                  onClick={() => gotoPage(page - 1)}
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
                  disabled={loading || page >= totalPages}
                  aria-controls="chan-doan-results"
                  onClick={() => gotoPage(page + 1)}
                  data-testid="chan-doan-next"
                >
                  Trang sau
                </AppButton>
              </nav>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
