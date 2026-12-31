'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText, identityText } from '@/lib/identity-text';
import { diagnosePageState, type DiagnosePage, type DiagnoseRow } from '@/lib/diagnose-page';
import { AppButton, AppTable } from '@his-next/ui-web';
import { mau3EmptyTableCls } from '@/components/Mau3States';
import { browsePageLabel, clampCatalogPage } from './ServerPagedBrowse';

// Vòng 53 S4 a11y: AppButton dùng chung còn màu teal/xám slate
// ở variant gốc — khai tường minh tại nơi dùng như ChargeFee/
// ServerPaged: một xanh #003087, chữ trắng/xanh trên trắng đạt
// AA, đích chạm ≥44px cả hai chiều, viền focus-visible đặc;
// nút phân trang biên dùng chữ phụ #425466 trên xám nhạt thay
// mờ opacity (tương phản không phụ thuộc nền trang).
// Vòng 63 S3 a11y: aria-disabled không phải disabled gốc nên
// ở forced-colors trình duyệt không tự xám nút biên đang
// khóa — chữ/viền khóa lấy GrayText hệ thống như vòng
// 58/61/62, mang dấu ! vì lớp khóa thường dùng !text/!border,
// giao diện thường giữ nguyên.
// Vòng 68 S3 a11y: mọi viền tiêu điểm màu tác giả của tệp
// này (nút chính/phụ, ô tìm, dòng tổng, thử tải lại, vùng
// bảng) ép về Highlight hệ thống ở forced-colors như vòng
// 64–67; dòng tổng nhận tiêu điểm chương trình dùng viền
// focus: thật để bấm chuột xong vẫn thấy tiêu điểm ở đâu.
// Vòng 74 S3 a11y: vạch trên thẻ tìm + vạch trái dòng tổng/
// hộp tải/lỗi/rỗng lấy Highlight hệ thống ở forced-colors
// (màu tác giả bị cưỡng bức về viền thường); placeholder ô
// tìm lấy GrayText hệ thống ở forced-colors để gợi ý không
// trông như dữ liệu đã nhập (mẫu vòng 73).
const mau3PrimaryBtnCls =
  'min-h-[44px] min-w-[44px] !bg-[#003087] ![background-image:none] !text-white hover:!bg-[#00215c] hover:![background-image:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';
const mau3SecondaryBtnCls =
  'min-h-[44px] min-w-[44px] !bg-white ![background-image:none] !text-[#003087] !border !border-[#768692] hover:!bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';
const mau3PaginationDisabledCls =
  'aria-disabled:cursor-not-allowed aria-disabled:!border-[#d0d7de] aria-disabled:!bg-[#f0f4f5] aria-disabled:!text-[#425466] aria-disabled:hover:!bg-[#f0f4f5] aria-disabled:forced-colors:!border-[GrayText] aria-disabled:forced-colors:!text-[GrayText]';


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
 * thẻ tìm trắng viền xám + biểu tượng kính lúp + gợi ý chỉ đọc, mã
 * chẩn đoán/mã ICD-10 dạng chữ thường, tên chẩn đoán đậm xanh biển sâu,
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
  // Vòng 52 S6: lỗi validation tại ô tìm tách khỏi lỗi tải dữ
  // liệu — gắn aria-invalid/aria-describedby vào chính ô nhập,
  // giữ nguyên kết quả đang xem và không gọi BFF khi từ khóa
  // không hợp lệ (trước đây lỗi chỉ nằm ở hộp kết quả, ô nhập
  // không được đánh dấu và kết quả cũ bị xóa).
  const [keywordError, setKeywordError] = useState<string | null>(null);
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
      // Vòng 52 S3: đang kẹp trang vượt cuối thì giữ loading
      // tới khi effect tải trang cuối thật xong, không nháy
      // trạng thái rỗng giả giữa hai lần tải.
      let clampingPage = false;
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
          // Vòng 52 S3: lát rỗng mà trang vượt cuối thật (tổng
          // đã co lại) thì kẹp về trang cuối thật; đổi trang
          // kích hoạt effect tải lại đúng trang đó, không hiện
          // "Không tìm thấy chẩn đoán nào" khi tổng còn > 0.
          const clampedPage = clampCatalogPage(p, parsed.total, pageSize);
          if (parsed.data.length === 0 && clampedPage !== p) {
            clampingPage = true;
            setPage(clampedPage);
          } else {
            setResult(parsed);
          }
        }
      } catch {
        if (!isLatest()) return;
        setError('Không kết nối được máy chủ, vui lòng thử lại');
        setResult(null);
      } finally {
        if (isLatest() && !clampingPage) setLoading(false);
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
      // Vòng 52 S6: chặn trước khi tìm (không gọi BFF, không
      // ghi gì), lỗi gắn vào ô nhập qua aria-describedby và
      // kết quả đang xem giữ nguyên để sửa từ khóa tại chỗ.
      setKeywordError('Từ khóa tìm kiếm tối đa 200 ký tự, vui lòng rút ngắn rồi tìm lại');
      // Vòng 22 S4: lỗi tại ô tìm thì tiêu điểm về chính ô tìm
      // để sửa ngay, không để người dùng tự dò lại vị trí.
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
      return;
    }
    setKeywordError(null);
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
        className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-t-4 border-t-[#003087] bg-white p-4 forced-colors:border-t-[Highlight] shadow-none sm:p-5"
        role="search"
        aria-label="Tìm kiếm chẩn đoán"
      >
        <label htmlFor="chan-doan-search-input" className="mb-1 block text-base font-semibold text-[#212b32]">
          Tìm theo mã hoặc tên chẩn đoán
        </label>
        <p id="chan-doan-search-hint" className="mb-3 text-sm leading-relaxed text-[#4c6272]">
          Tra cứu chỉ đọc theo mã chẩn đoán, mã ICD-10 hoặc một phần tên chẩn đoán.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <span className="relative block min-w-0 flex-1">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#003087]">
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
            aria-invalid={keywordError ? true : undefined}
            aria-describedby={
              keywordError
                ? 'chan-doan-search-hint chan-doan-search-error'
                : 'chan-doan-search-hint'
            }
            onChange={(e) => {
              setKeyword(e.target.value);
              // Vòng 52 S6: bắt đầu sửa từ khóa thì gỡ đánh dấu
              // lỗi cũ ngay, như các biểu mẫu khác trong cổng.
              if (keywordError) setKeywordError(null);
            }}
            placeholder="Ví dụ: A00, hoặc tên chẩn đoán"
              className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white py-3 pl-11 pr-4 text-base text-[#212b32] shadow-none outline-none transition placeholder:text-[#4c6272] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] sm:text-lg focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
            />
          </span>
          <AppButton type="submit" data-testid="chan-doan-search-button" aria-label="Tìm kiếm chẩn đoán" aria-busy={loading || undefined} className={mau3PrimaryBtnCls}>
            Tìm kiếm
          </AppButton>
          {keyword.trim() || appliedQ ? (
            <AppButton
              type="button"
              variant="secondary"
              className={mau3SecondaryBtnCls}
              data-testid="chan-doan-clear-search"
              aria-label="Xóa từ khóa tìm kiếm chẩn đoán"
              onClick={() => {
                setKeyword('');
                setKeywordError(null);
                setAppliedQ('');
                setPage(1);
                // Nút tự gỡ khỏi DOM sau khi xóa: trả tiêu điểm
                // về ô tìm thay vì rơi về đầu trang.
                // Vòng 80 S3 a11y: tiền kiểm ô tìm — ẩn (không rect/
                // visibility) hoặc trong cây inert/aria-hidden thì
                // focus() lặng lẽ thất bại/đưa tiêu điểm vào cây ẩn,
                // lùi về main tabIndex -1 (mẫu vòng 76/77).
                const searchInput = searchInputRef.current;
                if (
                  !searchInput ||
                  searchInput.getClientRects().length === 0 ||
                  getComputedStyle(searchInput).visibility === 'hidden' ||
                  getComputedStyle(searchInput).visibility === 'collapse' ||
                  searchInput.closest('[inert],[aria-hidden="true"]')
                ) {
                  document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus();
                } else searchInputRef.current?.focus();
              }}
            >
              Xóa từ khóa
            </AppButton>
          ) : null}
        </div>
        {keywordError ? (
          <p
            id="chan-doan-search-error"
            role="alert"
            data-testid="chan-doan-search-error"
            className="mt-2 text-sm font-medium text-red-700"
          >
            {keywordError}
          </p>
        ) : null}
      </form>

      <section aria-label="Kết quả tra cứu chẩn đoán">
        {/* Vòng 86 S3 a11y: đích tiêu điểm chương trình thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi tiêu điểm không phải focus-visible (sau bấm chuột), kể cả forced-colors. */}
        <p ref={totalRef} tabIndex={-1} role="status" aria-live="polite" className="flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center gap-2 break-words rounded-sm border border-[#d8dde0] bg-white border-l-4 border-l-[#003087] px-4 py-2 text-left forced-colors:border-l-[Highlight] text-sm font-semibold tabular-nums text-[#003087] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]" data-testid="chan-doan-total">
          <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">{loading
            ? 'Đang tải dữ liệu…'
            : result
              ? `Tổng ${result.total.toLocaleString('vi-VN')} dòng${appliedQ ? ` — khớp từ khóa “${appliedQ}”` : ''} — trang ${page.toLocaleString('vi-VN')} / ${totalPages.toLocaleString('vi-VN')}`
              : 'Chưa tải được dữ liệu'}</span>
        </p>

        <div data-testid="chan-doan-board" className="mt-3" aria-busy={loading || undefined}>
          {loading && (
            <p data-testid="chan-doan-loading" role="status" aria-live="polite" className="flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-sm font-medium text-[#003087] shadow-none">
              <span aria-hidden="true" className="his-crud-spinner shrink-0" />
              <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải dữ liệu chẩn đoán thật…</span>
            </p>
          )}
          {!loading && error && (
            <div data-testid="chan-doan-error" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0">
              {/* Vòng 51 S3 a11y: role="alert" chỉ bọc tiêu đề + câu chữ lỗi, nút thử tải lại nằm ngoài vùng live assertive. */}
              <div role="alert">
                <p className="font-semibold">Chưa tải được danh mục chẩn đoán</p>
                <p className="mt-1">{error}</p>
              </div>
              {/* Vòng 88 S3 a11y: nút tắt outline + ring box-shadow ở focus: thêm bộ bốn lớp focus:forced-colors:!outline… Highlight (mẫu vòng 67/82), tiêu điểm chuột không vô hình ở forced-colors. */}
              <button type="button" data-testid="chan-doan-retry" aria-label="Thử tải lại danh mục chẩn đoán" onClick={() => { pendingResultFocusRef.current = true; void load(appliedQ, page); }} className="mt-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#212b32] transition hover:border-[#003087] hover:bg-[#f0f4f5] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]">
                Thử tải lại
              </button>
            </div>
          )}
          {!loading && !error && result && result.data.length === 0 && (
            <div data-testid="chan-doan-empty" role="status" className="flex min-h-[72px] w-full min-w-0 max-w-none flex-col items-start justify-start rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none">
              <p className="text-sm font-semibold text-[#212b32]">Không tìm thấy chẩn đoán nào khớp điều kiện tìm kiếm.</p>
              <p className="mt-1 text-sm text-[#4c6272]">Thử mã ICD-10 ngắn hơn hoặc một phần tên chẩn đoán, rồi bấm Tìm kiếm.</p>
            </div>
          )}
          {!loading && !error && result && result.data.length > 0 && (
            <>
              <p className="his-table-hint">
                <span aria-hidden="true">↔</span>
                Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
              </p>
              {/* Vòng 50 S2 mẫu 3: bảng trắng một viền, đầu bảng xám nhạt #f0f4f5 chữ tối, bỏ khung slate bo góc của AppTable dùng chung lồng trong khung ngoài (hai viền) như lưới BaseCrud/ChargeFee/ServerPaged; không đổi dữ liệu, nhãn truy cập hay data-testid. */}
              <div role="region" aria-label="Bảng danh mục chẩn đoán, cuộn ngang để xem thêm cột" tabIndex={0} className={`his-crud-table his-crud-scroll max-w-full overflow-x-auto rounded-sm border border-[#d8dde0] bg-white shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] w-full [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#212b32] [&_thead_th]:!border-b [&_thead_th]:!border-[#d8dde0] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&_tbody_td]:!text-[#212b32] [&>div]:!rounded-none [&>div]:!border-0 ${mau3EmptyTableCls}`}>
                <AppTable
                  caption="Danh mục chẩn đoán"
                  rows={result.data}
                  getRowKey={(_, i) => String(i)}
                  columns={[
                    {
                      key: 'ZDDM',
                      header: 'Mã chẩn đoán',
                      render: (row: DiagnoseRow) => (
                        cell(row.ZDDM) === '—' ? <span data-testid="chan-doan-row"><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã chẩn đoán</span></span> : (
                        <span data-testid="chan-doan-row" className="font-mono text-sm font-bold text-[#003087]">
                          {cell(row.ZDDM)}
                        </span>
                        )
                      ),
                    },
                    {
                      key: 'ZDMC',
                      header: 'Tên chẩn đoán',
                      render: (row: DiagnoseRow) => (
                        cell(row.ZDMC) === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có tên chẩn đoán</span></> : <span className="font-semibold text-[#212b32] [overflow-wrap:anywhere]">{cell(row.ZDMC)}</span>
                      ),
                    },
                    {
                      key: 'ZDDM_ICD10',
                      header: 'Mã ICD-10 gốc',
                      render: (row: DiagnoseRow) =>
                        cell(row.ZDDM_ICD10) === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã ICD-10 gốc</span></> : <span className="font-mono text-sm font-bold text-[#003087]">{cell(row.ZDDM_ICD10)}</span>,
                    },
                  ]}
                />
              </div>
              <nav aria-label="Phân trang danh mục chẩn đoán" className="mt-3 flex flex-wrap items-center gap-3">
                <AppButton
                  type="button"
                  variant="secondary"
                  aria-disabled={page <= 1}
                  className={`${mau3SecondaryBtnCls} ${mau3PaginationDisabledCls}`}
                  aria-label={browsePageLabel('prev', page - 1, 'danh mục chẩn đoán', page <= 1 ? 'first' : undefined)}
                  onClick={() => { if (page <= 1) return; pendingResultFocusRef.current = true; setPage(page - 1); }}
                  data-testid="chan-doan-prev"
                >
                  Trang trước
                </AppButton>
                <span data-testid="chan-doan-pageinfo" role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center text-sm font-semibold tabular-nums text-[#4c6272]">
                  Trang {page.toLocaleString('vi-VN')} / {totalPages.toLocaleString('vi-VN')}
                </span>
                <AppButton
                  type="button"
                  variant="secondary"
                  aria-disabled={page >= totalPages}
                  className={`${mau3SecondaryBtnCls} ${mau3PaginationDisabledCls}`}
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
