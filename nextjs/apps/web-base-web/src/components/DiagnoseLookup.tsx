'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText, identityText } from '@/lib/identity-text';
import { diagnosePageState, type DiagnosePage, type DiagnoseRow } from '@/lib/diagnose-page';
import { AppButton, AppTable } from '@his-next/ui-web';
import { browsePageLabel } from './ServerPagedBrowse';


function cell(v: unknown): string {
  // dot-2054: mã/tên object/bool/Infinity/trắng -> '—' (trước
  // đây type string nhưng runtime object crash render React).
  return identityText(v) || '—';
}

/**
 * Tra cứu danh mục chẩn đoán chỉ-đọc — dot-119 #131 (mẫu CIS DictionaryLookup
 * dot-72/102). Ô tìm kiếm lớn + bảng phân trang server-side qua BFF
 * GET /api/danh-muc/chan-doan: trình duyệt chỉ nhận pageSize dòng/trang,
 * dot-3412: premium ocean/trắng bảng-biểu mẫu-trạng thái (mẫu HIS/EMR: banner trạng thái có hành động thử lại, rỗng có hướng dẫn, focus rõ, đích chạm ≥44px; senior tự approve, không đổi logic/API). KHÔNG BAO GIỜ nhận full list 37781 dòng (BFF cache 60s, lọc + phân trang
 * ở server). Phần tra cứu này không có nút thêm/sửa/xóa; ghi thật ở mục
 * Quản trị chẩn đoán bên dưới cùng trang.
 * Vòng 21 S3 premium ocean (senior tự duyệt, mẫu tra cứu HIS/EMR):
 * thẻ tìm vạch gradient + biểu tượng kính lúp + gợi ý chỉ đọc, mã
 * chẩn đoán/mã ICD-10 dạng chip, tên chẩn đoán đậm xanh biển sâu,
 * tổng số/phân trang định dạng vi-VN. Chỉ trình bày — không đổi
 * API, nghiệp vụ, route hay data-testid.
 * Vòng 22 S4 a11y: phân trang nêu trang đích, xóa từ khóa trả
 * tiêu điểm về ô tìm (nút tự gỡ khỏi DOM), tìm/chuyển trang
 * xong tiêu điểm về dòng tổng kết quả thay vì rơi về đầu trang
 * khi bảng bị thay bằng trạng thái tải.
 */
export function DiagnoseLookup({ pageSize = 15 }: { pageSize?: number }) {
  const [keyword, setKeyword] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<DiagnosePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  // Vòng 22 S4: giữ tiêu điểm qua các đường tự gỡ nút (xóa từ
  // khóa) và thay bảng bằng trạng thái tải (tìm/chuyển trang).
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const totalRef = useRef<HTMLParagraphElement | null>(null);
  const pendingResultFocusRef = useRef(false);
  useEffect(() => {
    if (loading || !pendingResultFocusRef.current) return;
    pendingResultFocusRef.current = false;
    totalRef.current?.focus();
  }, [loading]);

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
        // dot-2183: payload lệch spec paginateDiagnose (dòng rác,
        // total/count hỏng hoặc không khớp slice) -> lỗi tường minh,
        // không lọc lặng/lùi tổng như dot-2054. Rỗng thật và trang
        // vượt cuối vẫn hợp lệ (diagnose-page.ts).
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

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = keyword.trim();
    // dot-r17-s2: chặn từ khóa quá 200 ký tự ngay tại trình duyệt (giới
    // hạn BFF vòng 15) — báo rõ giới hạn thay vì lỗi 400 chung chung.
    if (q.length > 200) {
      setError('Từ khóa tìm kiếm tối đa 200 ký tự, vui lòng rút ngắn rồi tìm lại');
      setResult(null);
      // Vòng 22 S4: lỗi tại ô tìm thì tiêu điểm về chính ô tìm
      // để sửa ngay, không để người dùng tự dò lại vị trí.
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
      return;
    }
    pendingResultFocusRef.current = true;
    // dot-r15-s3: bấm Tìm kiếm lại với đúng từ khóa và trang hiện tại
    // trước đây là no-op (state không đổi nên effect không chạy) — sau
    // lỗi tải, người dùng kẹt với thông báo lỗi dù đã bấm tìm lại.
    // Trường hợp đó tải lại tường minh; đổi từ khóa/trang vẫn qua effect.
    if (q === appliedQ && page === 1) {
      void load(q, 1);
      return;
    }
    setAppliedQ(q);
    setPage(1);
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / pageSize)) : 1;

  return (
    <div className="space-y-6">
      <form
        onSubmit={onSearch}
        className="relative overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)] sm:p-5 sm:pt-6"
        role="search"
        aria-label="Tìm kiếm chẩn đoán"
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <label htmlFor="chan-doan-search-input" className="mb-1 block text-base font-semibold text-[var(--his-ocean-deep)]">
          Tìm theo mã hoặc tên chẩn đoán
        </label>
        <p className="mb-3 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">
          Tra cứu chỉ đọc theo mã chẩn đoán, mã ICD-10 hoặc một phần tên chẩn đoán.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <span className="relative block min-w-0 flex-1">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--his-ocean-primary)]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
            ref={searchInputRef}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            id="chan-doan-search-input"
            data-testid="chan-doan-search-input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: A00, hoặc tên chẩn đoán"
              className="min-h-[44px] w-full min-w-0 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white py-3 pl-11 pr-4 text-base text-[var(--his-ocean-text)] shadow-[0_1px_2px_rgb(7_59_92/0.06)] outline-none transition placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)] sm:text-lg"
            />
          </span>
          <AppButton type="submit" data-testid="chan-doan-search-button" aria-label="Tìm kiếm chẩn đoán">
            Tìm kiếm
          </AppButton>
          {keyword.trim() || appliedQ ? (
            <AppButton
              type="button"
              variant="secondary"
              data-testid="chan-doan-clear-search"
              aria-label="Xóa từ khóa tìm kiếm chẩn đoán"
              onClick={() => {
                setKeyword('');
                setAppliedQ('');
                setPage(1);
                // Nút tự gỡ khỏi DOM sau khi xóa: trả tiêu điểm
                // về ô tìm thay vì rơi về đầu trang.
                searchInputRef.current?.focus();
              }}
            >
              Xóa từ khóa
            </AppButton>
          ) : null}
        </div>
      </form>

      <section aria-label="Kết quả tra cứu chẩn đoán">
        <p ref={totalRef} tabIndex={-1} role="status" aria-live="polite" className="inline-flex min-h-[44px] max-w-full flex-wrap items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] border-l-4 border-l-[var(--his-ocean-primary)] px-4 py-2 text-sm font-semibold tabular-nums text-[var(--his-ocean-deep)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]" data-testid="chan-doan-total">
          {loading
            ? 'Đang tải dữ liệu…'
            : result
              ? `Tổng ${result.total.toLocaleString('vi-VN')} dòng${appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''} — trang ${page.toLocaleString('vi-VN')} / ${totalPages.toLocaleString('vi-VN')}`
              : 'Chưa tải được dữ liệu'}
        </p>

        <div data-testid="chan-doan-board" className="mt-3" aria-busy={loading || undefined}>
          {loading && (
            <p data-testid="chan-doan-loading" role="status" aria-live="polite" className="flex min-h-[44px] items-center gap-2 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium text-[var(--his-ocean-header)]">
              <span aria-hidden="true" className="his-crud-spinner" />
              Đang tải dữ liệu chẩn đoán thật…
            </p>
          )}
          {!loading && error && (
            <div data-testid="chan-doan-error" role="alert" className="rounded-[var(--his-radius-md)] border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-[0_4px_14px_rgb(7_59_92/0.08)]">
              <p className="font-semibold">Chưa tải được danh mục chẩn đoán</p>
              <p className="mt-1">{error}</p>
              <button type="button" data-testid="chan-doan-retry" aria-label="Thử tải lại danh mục chẩn đoán" onClick={() => { pendingResultFocusRef.current = true; void load(appliedQ, page); }} className="mt-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:border-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] focus:outline-none focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
                Thử tải lại
              </button>
            </div>
          )}
          {!loading && !error && result && result.data.length === 0 && (
            <div data-testid="chan-doan-empty" role="status" className="rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center">
              <p className="text-sm font-semibold text-[var(--his-ocean-deep)]">Không tìm thấy chẩn đoán nào khớp điều kiện tìm kiếm.</p>
              <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">Thử mã ICD-10 ngắn hơn hoặc một phần tên chẩn đoán, rồi bấm Tìm kiếm.</p>
            </div>
          )}
          {!loading && !error && result && result.data.length > 0 && (
            <>
              <p className="his-table-hint">
                <span aria-hidden="true">↔</span>
                Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
              </p>
              <div role="region" aria-label="Bảng danh mục chẩn đoán, cuộn ngang để xem thêm cột" tabIndex={0} className="his-crud-table his-crud-scroll max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white shadow-[0_4px_14px_rgb(7_59_92/0.08)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
                <AppTable
                  caption="Danh mục chẩn đoán"
                  rows={result.data}
                  getRowKey={(_, i) => String(i)}
                  columns={[
                    {
                      key: 'ZDDM',
                      header: 'Mã chẩn đoán',
                      render: (row: DiagnoseRow) => (
                        <span data-testid="chan-doan-row" className="inline-flex min-h-[28px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">
                          {cell(row.ZDDM)}
                        </span>
                      ),
                    },
                    {
                      key: 'ZDMC',
                      header: 'Tên chẩn đoán',
                      render: (row: DiagnoseRow) => (
                        <span className="font-semibold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]">{cell(row.ZDMC)}</span>
                      ),
                    },
                    {
                      key: 'ZDDM_ICD10',
                      header: 'Mã ICD-10 gốc',
                      render: (row: DiagnoseRow) =>
                        cell(row.ZDDM_ICD10) === '—' ? '—' : <span className="inline-flex min-h-[28px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{cell(row.ZDDM_ICD10)}</span>,
                    },
                  ]}
                />
              </div>
              <nav aria-label="Phân trang danh mục chẩn đoán" className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  aria-disabled={page <= 1}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  aria-label={browsePageLabel('prev', page - 1, 'danh mục chẩn đoán', page <= 1 ? 'first' : undefined)}
                  onClick={() => { if (page <= 1) return; pendingResultFocusRef.current = true; setPage(page - 1); }}
                  data-testid="chan-doan-prev"
                >
                  Trang trước
                </AppButton>
                <span data-testid="chan-doan-pageinfo" role="status" aria-live="polite" aria-current="page" className="inline-flex min-h-[44px] items-center rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-2 text-sm font-semibold tabular-nums text-[var(--his-ocean-header)]">
                  Trang {page.toLocaleString('vi-VN')} / {totalPages.toLocaleString('vi-VN')}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  aria-disabled={page >= totalPages}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  aria-label={browsePageLabel('next', page + 1, 'danh mục chẩn đoán', page >= totalPages ? 'last' : undefined)}
                  onClick={() => { if (page >= totalPages) return; pendingResultFocusRef.current = true; setPage(page + 1); }}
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
