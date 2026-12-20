'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { cellValue } from './LisPacsBrowser';
import { errorText, objectRows, safeCount } from '@/lib/text-normalize';

export interface DictionaryColumn {
  key: string;
  header: string;
  /**
   * Định dạng ô: 'money' = số tiền vi-VN 2 chữ số thập phân. Mặc định text thô.
   * CHỈ dùng cờ kiểu này — KHÔNG truyền function `render` qua props: trang
   * (Server Component) không được truyền function sang Client Component
   * (Next.js cấm serialize function qua RSC boundary — lỗi runtime
   * "Functions cannot be passed directly to Client Components").
   */
  kind?: 'money';
}

const VI_MONEY = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type PageData = { data: Record<string, unknown>[]; total: number; count: number };

/**
 * Ô tìm kiếm lớn + bảng kết quả phân trang server-side — dot-102 #98/#99a.
 *
 * Dùng cho 3 trang từ điển chỉ-đọc qua BFF /api/lis-pacs/* ← WebAPI.Manage
 * 8016 (POST api/lis/HisDiagnoseQuery / HisOperationQuery / LisFeeItemQuery).
 * Lối vào chính là 1 ô tìm kiếm lớn (mã hoặc tên); kết quả lọc + phân
 * trang ở BFF — trình duyệt chỉ nhận pageSize dòng/trang, KHÔNG BAO GIỜ
 * nhận full list. Riêng 2 từ điển lớn (37.781 chẩn đoán / 13.470 thủ thuật):
 * endpoint 8016 không có tham số tìm kiếm/phân trang, trả toàn bộ mỗi lần
 * gọi (file JSON 5,0 MB / 2,1 MB) nên BFF cache full list trong bộ nhớ tối
 * đa 60 giây (getCachedFullList trong lib/manage-api.ts), lọc + phân trang
 * ở server rồi mới trả 15 dòng/trang về browser.
 */
export function DictionaryLookup({
  endpoint,
  columns,
  placeholder,
  testIdPrefix,
  pageSize = 15,
}: {
  endpoint: string;
  columns: DictionaryColumn[];
  placeholder: string;
  testIdPrefix: string;
  pageSize?: number;
}) {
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
          pageSize: String(Number.isFinite(pageSize) ? Math.min(100, Math.max(1, Math.trunc(pageSize))) : 15),
          ...(q ? { keyword: q } : {}),
        });
        const res = await fetch(`${endpoint}?${qs}`);
        const json = (await res.json().catch(() => null)) as {
          ok: boolean;
          error?: string;
          data?: Record<string, unknown>[];
          total?: number;
          count?: number;
        } | null;
        if (!isLatest()) return;
        if (!res.ok || json?.ok !== true || !Array.isArray(json.data)) {
          setError(errorText(`Không tải được dữ liệu (HTTP ${res.status})`, json?.error));
          setResult(null);
        } else {
          // dot-1619: total/count âm/thập phân/nhỏ hơn số dòng hiện thô.
          // dot-1652: dòng null/vô hướng trong data từng vỡ render ô.
          const rows = objectRows<Record<string, unknown>>(json.data);
          setResult({
            data: rows,
            total: safeCount(json.total, rows.length),
            count: safeCount(json.count, rows.length),
          });
        }
      } catch {
        if (!isLatest()) return;
        setError('Không kết nối được máy chủ, vui lòng thử lại');
        setResult(null);
      } finally {
        if (isLatest()) setLoading(false);
      }
    },
    [endpoint, pageSize],
  );

  useEffect(() => {
    void load(appliedQ, page);
  }, [appliedQ, page, load]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = keyword.trim();
    // dot-1951: nộp lại đúng từ khóa đã áp (kể cả chỉ khác đệm) ở
    // trang 1 từng không đổi state nào nên effect không chạy lại —
    // lỗi tải không có đường thử lại bằng nút Tìm; tải thẳng.
    if (q === appliedQ && page === 1) {
      void load(q, 1);
      return;
    }
    setAppliedQ(q);
    setPage(1);
  }

  const safePageSize = Number.isFinite(pageSize)
    ? Math.min(100, Math.max(1, Math.trunc(pageSize)))
    : 15;
  const totalPages = result ? Math.max(1, Math.ceil(result.total / safePageSize)) : 1;
  const safePage = Math.min(Math.max(1, page), totalPages);
  // dot-1619: tổng co lại làm page vượt cuối từng hiện 'Trang 999/5'
  // + bảng rỗng; kẹp về trang cuối và tải lại trang đó.
  useEffect(() => {
    if (result && page > totalPages) setPage(totalPages);
  }, [result, page, totalPages]);
  const tableColumns = columns.map((c, idx) => ({
    key: c.key,
    header: c.header,
    render: (row: Record<string, unknown>) => {
      const v = row[c.key];
      // dot-1607: tiền NaN/Infinity hiện '—' qua cellValue, không format thô.
      const content = c.kind === 'money' && typeof v === 'number' && Number.isFinite(v) ? VI_MONEY.format(v) : cellValue(v);
      // Cột đầu mang testid để E2E đếm dòng + so sánh dữ liệu giữa các trang.
      return idx === 0 ? <span data-testid={`${testIdPrefix}-row`}>{content}</span> : content;
    },
  }));

  return (
    <div className="space-y-6">
      <form
        onSubmit={onSearch}
        className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
        role="search"
        aria-label="Tìm kiếm từ điển"
      >
        <label htmlFor={`${testIdPrefix}-search-input`} className="mb-2 block text-base font-medium text-slate-700">
          Tìm theo mã hoặc tên
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={`${testIdPrefix}-search-input`}
            name="keyword"
            aria-label="Tìm theo mã hoặc tên"
            data-testid={`${testIdPrefix}-search-input`}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={placeholder}
            className="min-w-0 flex-1 rounded-md border border-slate-300 px-4 py-3 text-lg"
            aria-label="Từ khóa tìm kiếm (mã hoặc tên)"
          />
          <AppButton type="submit" data-testid={`${testIdPrefix}-search-button`}>
            Tìm kiếm
          </AppButton>
        </div>
      </form>

      <section aria-label="Kết quả tra cứu">
        <p className="text-sm text-slate-600" data-testid={`${testIdPrefix}-total`}>
          {loading
            ? 'Đang tải dữ liệu…'
            : result
              ? `Tổng ${result.total} dòng${appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''} — trang ${safePage} / ${totalPages}`
              : 'Chưa tải được dữ liệu'}
        </p>

        <div data-testid={`${testIdPrefix}-board`} className="mt-3">
          {loading && <p data-testid={`${testIdPrefix}-loading`}>Đang tải dữ liệu…</p>}
          {!loading && error && (
            <p data-testid={`${testIdPrefix}-error`} role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {!loading && !error && result && result.data.length === 0 && (
            <p data-testid={`${testIdPrefix}-empty`}>Không tìm thấy dòng nào khớp điều kiện tìm kiếm.</p>
          )}
          {!loading && !error && result && result.data.length > 0 && (
            <>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <AppTable
                  caption="Kết quả tra cứu"
                  rows={result.data}
                  getRowKey={(_, i) => String(i)}
                  columns={tableColumns}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                  data-testid={`${testIdPrefix}-prev`}
                >
                  Trang trước
                </AppButton>
                <span data-testid={`${testIdPrefix}-pageinfo`}>
                  Trang {safePage} / {totalPages}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                  data-testid={`${testIdPrefix}-next`}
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
