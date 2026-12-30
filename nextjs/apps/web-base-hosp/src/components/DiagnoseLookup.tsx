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
  // dot-2734 (review134 X-21): sửa focus phân trang rơi BODY
  // (FAIL thật vòng 133). focusTargetRef = nút phân trang gốc +
  // nút kề (mẫu Catalog dot-2712), null = trả về board;
  // focusArmedRef = đã qua chu kỳ loading thật của pending này;
  // loadingRef đồng bộ trong load() để phát hiện chu kỳ tải
  // mới (kẹp trang) trước khi tiêu pending.
  const focusTargetRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const focusArmedRef = useRef(false);
  const loadingRef = useRef(false);

  const load = useCallback(
    async (q: string, p: number) => {
      const seq = ++seqRef.current;
      const isLatest = () => seq === seqRef.current;
      loadingRef.current = true;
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
        if (isLatest()) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [pageSize],
  );

  useEffect(() => {
    void load(appliedQ, page);
  }, [appliedQ, page, load]);

  // dot-2734 (review134 X-21): chỉ trả focus khi đã rơi về
  // BODY sau tìm/đổi trang — không cướp focus nếu người dùng
  // đã tab đi nơi khác (submit còn mounted giữ focus), không
  // chạy ở tải đầu. dot-2724 tiêu pending ngay ở commit đổi
  // page (loading còn false, nút còn focus) nên khi nav
  // unmount lúc tải, focus rơi BODY không ai trả (FAIL vòng
  // 133): nay pending chỉ tiêu sau khi effect đã thấy
  // loading=true (armed), và hoãn qua microtask kiểm tra lại
  // loadingRef để chu kỳ tải mới (kẹp trang cuối) giữ pending
  // chờ thay vì trả focus sớm. Đích phân trang: nút gốc
  // enabled → nút kề enabled → board (mẫu Catalog dot-2712).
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
  }, [loading, page, result]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = keyword.trim();
    // dot-2734: tìm lại đúng từ khóa ở trang 1 không kích
    // hoạt tải — không đặt pending treo.
    if (q !== appliedQ || page !== 1) {
      pendingFocusRef.current = true;
      focusTargetRef.current = null;
      focusArmedRef.current = false;
    }
    setAppliedQ(q);
    setPage(1);
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / pageSize)) : 1;

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    pendingFocusRef.current = true;
    focusTargetRef.current =
      p > page
        ? { id: 'chan-doan-next', fallbackId: 'chan-doan-prev' }
        : { id: 'chan-doan-prev', fallbackId: 'chan-doan-next' };
    focusArmedRef.current = false;
    setPage(p);
  }

  return (
    <div className="w-full min-w-0 space-y-4">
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
            className="min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-4 py-3 text-lg"
            // dot-2948 (review166 X-21): bỏ aria-label đè <label htmlFor>
            // — tên truy cập = nhãn hiển thị (WCAG 2.5.3 Label in Name).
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
              <div className="w-full overflow-x-auto rounded-lg border border-slate-200 bg-white [&_table]:w-full" tabIndex={0} role="region" aria-label="Bảng Danh mục chẩn đoán (cuộn ngang)">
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
                  id="chan-doan-prev"
                  variant="secondary"
                  disabled={loading || page <= 1}
                  // dot-2948: phân biệt với 2 phân trang BaseCrud cùng trang.
                  aria-label="Trang trước kết quả tra cứu chẩn đoán"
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
                  id="chan-doan-next"
                  variant="secondary"
                  disabled={loading || page >= totalPages}
                  aria-label="Trang sau kết quả tra cứu chẩn đoán"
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
