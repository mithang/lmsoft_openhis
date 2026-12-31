'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createLatestRequest } from '@/lib/latest-request';
import { identityText } from '@/lib/identity-text';
import { parseChargeCategoryRows, type ChargeCategoryRow } from '@/lib/charge-category-rows';
import { AppButton, AppTable } from '@his-next/ui-web';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState, mau3EmptyTableCls } from '@/components/Mau3States';
import { ServerPagedBrowse, browsePageLabel } from './ServerPagedBrowse';

/**
 * Trang thu phí (dot-62) — 2 phần, chỉ đọc:
 * (a) bảng nhóm thu phí (`GetChargeCategory` — ít dòng nên phân trang client
 * 10 dòng/trang); bấm 1 nhóm → (b) bảng hạng mục của nhóm đó
 * (`GetChargeItemPage` với `code=sfdlCode`, phân trang server).
 * Bấm 1 hạng mục → trang chi tiết `/danh-muc-thu-phi/[sfxmCode]`.
 * Đủ 4 trạng thái: loading / empty / error / success. Không nút ghi.
 * Vòng 35 S3 mẫu 3: bảng trắng full chiều rộng, đầu bảng xám
 * nhạt chữ đậm, kẻ dòng mỏng, nút chính xanh phẳng #003087;
 * mã nhóm/mã phiên âm/phạm vi/đếm kết quả là chữ thường trên
 * nền trắng (không chip/huy hiệu), số đếm/phân trang định dạng
 * vi-VN. Chỉ trình bày — không đổi API, nghiệp vụ, route hay
 * data-testid.
 * Vòng 22 S4 a11y: mở panel hạng mục đưa tiêu điểm tới tiêu đề
 * panel (aria-controls nối nút dòng với panel), phân trang nêu
 * trang đích và tới trang biên thì tiêu điểm về dòng trạng
 * thái trang thay vì rơi khi nút bị vô hiệu, xóa từ khóa trả
 * tiêu điểm về ô tìm, tìm xong tiêu điểm về dòng đếm kết quả.
 * Vòng 67 S3 a11y: bấm lại nhóm đang xem thì đóng panel hạng
 * mục đúng aria-pressed hai chiều (tiêu điểm ở nguyên nút),
 * nhãn nói rõ bấm để đóng; mọi viền tiêu điểm màu tác giả có
 * Highlight ở forced-colors, đích tiêu điểm chương trình
 * (vùng kết quả/đếm/trạng thái trang/tiêu đề panel) dùng viền
 * focus: thật để bấm chuột xong vẫn thấy tiêu điểm ở đâu.
 * Vòng 70 S2 mẫu 3: khung gốc/đầu mục/biểu mẫu tìm/vùng kết
 * quả/dòng đếm/hàng nút/phân trang/panel hạng mục trắng trải
 * hết chiều ngang căn trái, biểu mẫu tìm/panel/hộp gợi ý
 * vạch trái một xanh #003087 bo nhỏ (hết viền đứt), khung
 * bảng bỏ giới hạn chiều rộng mâu thuẫn với w-full, nút chính/phụ bo
 * nhỏ khử bóng như ServerPagedBrowse. Chỉ trình bày — không
 * đổi API, nghiệp vụ, route hay data-testid.
 * Vòng 75 S3 a11y: vạch trái biểu mẫu tìm/panel hạng mục/hộp
 * gợi ý lấy Highlight và chữ gợi ý ô tìm lấy GrayText ở
 * forced-colors, như OrgsClient/SystemAppsClient vòng 73 —
 * màu tác giả bị cưỡng bức về màu viền/chữ thường nên vạch
 * nhấn biến mất và gợi ý trông như dữ liệu đã nhập.
 */

type CategoryRow = ChargeCategoryRow;

// Vòng 35 S3 mẫu 3 (bảng dữ liệu): bảng trắng full chiều rộng,
// đầu bảng xám nhạt #f0f4f5 chữ đậm #1f2a33, kẻ dòng mỏng
// #e5e9ec, nút chính xanh phẳng #003087 (hover #00215c), nút
// phụ trắng viền xám chữ #003087; không màu chuyển, không huy
// hiệu/chip nhiều màu, không bóng đổ trang trí. Dùng ! vì
// globals.css (ngoài phạm vi slice này) còn nhuộm đầu bảng/nút
// chính bằng lớp không phân tầng; khi globals chuyển mẫu 3 thì
// bỏ ! vẫn giữ nguyên hiển thị. Chỉ trình bày — không đổi
// CRUD/phân trang/tìm kiếm/API/data-testid.
const mau3TableCls =
  'his-crud-table his-crud-scroll w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white text-left shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#1f2a33] [&_thead_th]:font-bold [&_thead_th]:!border-b [&_thead_th]:!border-[#d0d7de] [&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&>div]:!rounded-none [&>div]:!border-0' + ' ' + mau3EmptyTableCls;
const mau3PrimaryBtnCls =
  'min-h-[44px] min-w-[44px] !bg-[#003087] ![background-image:none] !text-white hover:!bg-[#00215c] hover:![background-image:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';
// Vòng 61 S3 a11y: nút phân trang biên aria-disabled lấy
// GrayText ở forced-colors (kèm ! để thắng lớp khóa !text/
// !border hiện có), tránh trông như bấm được khi đang khóa.
const mau3SecondaryBtnCls =
  'min-h-[44px] min-w-[44px] !bg-white ![background-image:none] !text-[#003087] !border !border-[#768692] hover:!bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';

const CATEGORY_PAGE_SIZE = 10;

function fmt(v: unknown): string {
  // dot-2049: object/bool/trắng không hiện '[object Object]'/'true' thô.
  // dot-2054: fmt là nền mã nhóm lọc hạng mục + tên/mã hiển thị
  // nên bool/object/mảng/không hữu hạn -> '—' như thiếu (không
  // 'Có'/JSON làm dlCode lọc), chuỗi trim đệm như dot-1953.
  return identityText(v) || '—';
}

/** Phạm vi ngoại/nội trú: 0 chung / 1 ngoại trú / 2 nội trú (bằng chứng Base HOSP/Sett); mã khác giữ mã. */
function mzzybzLabel(v: unknown): string {
  // dot-2050: mã object/bool/không hữu hạn/trắng -> '—' thay
  // 'Mã [object Object]'; mã chuỗi/số hữu hạn lạ giữ 'Mã <mã>'.
  if (typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) return '—';
  const code = String(v).trim();
  if (code === '') return '—';
  const labels: Record<string, string> = { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú' };
  return labels[code] ?? `Mã ${code}`;
}

export function ChargeFeeBrowse() {
  const [categories, setCategories] = useState<CategoryRow[] | null>(null);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [catPage, setCatPage] = useState(1);
  const [selected, setSelected] = useState<{ dlCode: string; dlmc: string } | null>(null);

  // dot-1945: tìm nhóm liên tiếp (Enter khi nút đang loading
  // vẫn submit) — response cũ không ghi đè kết quả mới,
  // không tắt loading sớm, lỗi cũ không che kết quả mới.
  const loadReq = useRef(createLatestRequest());
  // Vòng 22 S4: giữ tiêu điểm qua xóa từ khóa (nút tự gỡ), tìm
  // kiếm (vùng kết quả bị thay bằng trạng thái tải), phân trang
  // tới biên (nút bị vô hiệu) và mở panel hạng mục.
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const countRef = useRef<HTMLParagraphElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const pageStatusRef = useRef<HTMLSpanElement | null>(null);
  const panelHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const panelId = useId();
  const pendingResultFocusRef = useRef(false);
  useEffect(() => {
    if (loading || !pendingResultFocusRef.current) return;
    pendingResultFocusRef.current = false;
    (countRef.current ?? resultRef.current)?.focus();
  }, [loading]);
  useEffect(() => {
    if (selected) panelHeadingRef.current?.focus();
  }, [selected]);

  const fetchCategories = useCallback(async (kw: string) => {
    const token = loadReq.current.begin();
    setLoading(true);
    setError(null);
    setCatPage(1);
    try {
      const qs = new URLSearchParams();
      if (kw) qs.set('keyword', kw);
      const res = await fetch(`/api/danh-muc/nhom-thu-phi-manage?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; data?: unknown; error?: string };
      // dot-2054: error object không '[object Object]'.
      if (!res.ok || json.ok !== true)
        throw new Error(
          typeof json.error === 'string' && json.error.trim()
            ? json.error.trim()
            : `Tải dữ liệu thất bại (HTTP ${res.status})`,
        );
      // dot-2148: ok:true mà data không phải mảng object là payload
      // hỏng (spec BFF/.NET: SUCCESS luôn kèm List) — ném lỗi
      // fail-closed thay vì set []/lọc bỏ dòng thành rỗng giả;
      // [] thật giữ nguyên. Parse trước isLatest để lỗi payload
      // của request cũ vẫn bị catch lọc theo token như cũ.
      const rows = parseChargeCategoryRows(json.data);
      if (!loadReq.current.isLatest(token)) return;
      setCategories(rows);
    } catch (e) {
      if (!loadReq.current.isLatest(token)) return;
      setCategories(null);
      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    } finally {
      if (loadReq.current.isLatest(token)) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategories('');
    // Chỉ tải 1 lần lúc mở trang.
  }, []);

  const totalCatPages = Math.max(1, Math.ceil((categories?.length ?? 0) / CATEGORY_PAGE_SIZE));

  // Vòng 22 S4: chuyển tới trang đầu/cuối làm nút vừa bấm bị
  // vô hiệu và mất tiêu điểm; khi đó đưa tiêu điểm về dòng
  // trạng thái trang. Trang giữa giữ tiêu điểm ở nút để bấm
  // Enter chuyển tiếp nhiều trang.
  function gotoCatPage(next: number) {
    // Vòng 33 S2: nút biên aria-disabled vẫn bấm được — guard
    // chặn chuyển ngoài biên, tiêu điểm ở lại nút.
    if (next < 1 || next > totalCatPages) return;
    setCatPage(next);
    if (next <= 1 || next >= totalCatPages) {
      requestAnimationFrame(() => pageStatusRef.current?.focus());
    }
  }
  const catPageRows = (categories ?? []).slice(
    (catPage - 1) * CATEGORY_PAGE_SIZE,
    catPage * CATEGORY_PAGE_SIZE,
  );

  return (
    <div className="his-crud mt-4 w-full min-w-0 max-w-none bg-white text-left text-[#1f2a33]" data-testid="charge-fee-browse">
      <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 border-b border-[#d0d7de] bg-white pb-3 text-left">
        <h2 className="min-w-0 bg-white text-left text-lg font-bold text-[#1f2a33]">Nhóm thu phí</h2>
        <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Tra cứu chỉ đọc</span>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pendingResultFocusRef.current = true;
          void fetchCategories(keyword);
        }}
        className="mt-3 flex w-full min-w-0 max-w-none flex-col gap-4 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white p-4 text-left shadow-none"
        role="search"
        aria-label="Tìm kiếm nhóm thu phí"
      >
        {/* Vòng 92 S3 a11y: label chỉ chứa tiêu đề — gợi ý đích aria-describedby nằm ngoài label để không lọt vào tên truy cập của ô tìm rồi bị đọc lặp; khối bọc giữ nguyên lớp/hình học của label cũ. */}
        <div className="flex w-full min-w-0 max-w-none flex-col gap-1 bg-white text-left text-sm font-medium text-[#1f2a33]">
          <label htmlFor="charge-category-search-input">Tìm theo tên / mã nhóm</label>
          <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#003087]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
            ref={searchInputRef}
            id="charge-category-search-input"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="charge-category-search"
            aria-describedby="charge-category-search-hint"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: 04, Phí xét nghiệm…"
              className="min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white pl-11 pr-3 text-base text-[#1f2a33] outline-none transition placeholder:text-[#425466] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] shadow-none focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
            />
          </span>
          <span id="charge-category-search-hint" className="w-full min-w-0 max-w-none bg-white text-left text-sm font-normal leading-relaxed text-[#425466]">
            Gõ một phần tên hoặc mã nhóm rồi bấm Tìm nhóm thu phí; chọn Xem hạng mục ở một dòng để xem các hạng mục thuộc nhóm đó.
          </span>
        </div>
        <div className="flex w-full min-w-0 max-w-none flex-wrap gap-2 bg-white text-left">
          {/* Vòng 40 S4 a11y: không dùng loading gốc của AppButton
              (disabled gốc gỡ tiêu điểm + mờ opacity-50 còn 2,92:1);
              nút giữ bấm được như Enter lúc đang tải, aria-busy báo
              trạng thái cho trình đọc màn hình. */}
          <AppButton type="submit" aria-busy={loading || undefined} className={mau3PrimaryBtnCls}>
            Tìm nhóm thu phí
          </AppButton>
          {keyword.trim() ? (
            <AppButton
              type="button"
              variant="secondary"
              className={mau3SecondaryBtnCls}
              data-testid="charge-category-clear"
              aria-label="Xóa từ khóa tìm kiếm nhóm thu phí"
              onClick={() => {
                // Vòng 70 S3 a11y: xóa ý định chờ của lần Tìm
                // trước (nếu đang tải) — không thì tải xong tiêu
                // điểm bị kéo khỏi ô tìm về dòng đếm, trái ý
                // định trả tiêu điểm về ô tìm ở dưới.
                pendingResultFocusRef.current = false;
                setKeyword('');
                void fetchCategories('');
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
      </form>

      {/* Vòng 86 S3 a11y: đích tiêu điểm chương trình thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi tiêu điểm không phải focus-visible (sau bấm chuột), kể cả forced-colors. */}
      <div ref={resultRef} tabIndex={-1} className="mt-4 w-full min-w-0 max-w-none bg-white text-left focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline" data-testid="charge-category-result" aria-busy={loading || undefined}>
        {loading ? (
          <LoadingState label="Đang tải nhóm thu phí thật từ API gốc…" />
        ) : error ? (
          <ErrorState
            title="Không tải được nhóm thu phí"
            description={error}
            onRetry={() => { pendingResultFocusRef.current = true; void fetchCategories(keyword); }}
          />
        ) : (
          <>
            <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="mb-3 flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center break-words bg-white py-2 text-left text-sm font-semibold tabular-nums text-[#1f2a33] [overflow-wrap:anywhere] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline" data-testid="charge-category-count">
              {(categories?.length ?? 0) === 0
                ? 'Không tìm thấy nhóm thu phí nào với điều kiện trên.'
                : `Tìm thấy ${(categories?.length ?? 0).toLocaleString('vi-VN')} nhóm thu phí thật.`}
            </p>
            <p className="his-table-hint">
              <span aria-hidden="true">↔</span>
              Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
            </p>
            <div role="region" aria-label="Bảng nhóm thu phí, cuộn ngang để xem thêm cột" tabIndex={0} className={mau3TableCls}>
            <AppTable
              caption="Danh sách nhóm thu phí"
              columns={[
                {
                  key: 'dlCode',
                  header: 'Mã nhóm',
                  render: (r: CategoryRow) =>
                    /* Vòng 85 S3 a11y: ô trống dấu gạch kèm sr-only nêu rõ thiếu gì (mẫu vòng 45/71), trình đọc màn hình không bỏ qua dấu câu. */
                    fmt(r.dlCode) === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã nhóm</span></> : <span className="font-mono text-sm font-semibold text-[#1f2a33]">{fmt(r.dlCode)}</span>,
                },
                {
                  key: 'dlmc',
                  header: 'Tên nhóm',
                  render: (r: CategoryRow) => (
                    fmt(r.dlmc) === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có tên nhóm</span></> : <span className="font-semibold text-[#1f2a33] [overflow-wrap:anywhere]">{fmt(r.dlmc)}</span>
                  ),
                },
                {
                  key: 'py',
                  header: 'Mã phiên âm',
                  render: (r: CategoryRow) =>
                    fmt(r.py) === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã phiên âm</span></> : <span className="font-mono text-sm font-semibold text-[#1f2a33]">{fmt(r.py)}</span>,
                },
                {
                  key: 'mzzybz',
                  header: 'Ngoại trú / nội trú',
                  render: (r: CategoryRow) =>
                    mzzybzLabel(r.mzzybz) === '—' ? (
                      <><span aria-hidden="true">—</span><span className="sr-only">Chưa rõ ngoại trú / nội trú</span></>
                    ) : (
                      <span className="text-sm text-[#1f2a33]">{mzzybzLabel(r.mzzybz)}</span>
                    ),
                },
                {
                  key: '__items',
                  header: 'Hạng mục',
                  render: (r: CategoryRow) => {
                    // dot-1953: mã nhóm đệm trắng phải trim trước
                    // khi làm code lọc hạng mục/identity chọn —
                    // " 04 " gửi nguyên thì lọc sfdl khớp sai.
                    const code = fmt(r.dlCode).trim();
                    const name = fmt(r.dlmc).trim();
                    if (!code || code === '—') return <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã nhóm nên không xem được hạng mục</span></>;
                    const active = selected?.dlCode === code;
                    return (
                      <AppButton
                        variant={active ? 'primary' : 'secondary'}
                        className={active ? mau3PrimaryBtnCls : mau3SecondaryBtnCls}
                        aria-pressed={active}
                        aria-controls={active ? panelId : undefined}
                        aria-label={`${active ? 'Đang xem' : 'Xem'} hạng mục của nhóm ${code}${name && name !== '—' ? ` ${name}` : ''}${active ? ' — bấm để đóng' : ''}`}
                        onClick={() => setSelected(active ? null : { dlCode: code, dlmc: name })}
                      >
                        {active ? 'Đang xem' : 'Xem hạng mục'}
                      </AppButton>
                    );
                  },
                },
              ]}
              rows={catPageRows}
              getRowKey={(row, i) => `${fmt(row.dlCode)}-${i}`}
              emptyTitle="Không tìm thấy nhóm thu phí nào"
              emptyDescription="Thử tìm bằng từ khóa khác hoặc xóa từ khóa để xem toàn bộ nhóm thu phí."
            />
            </div>
            {totalCatPages > 1 ? (
              <nav aria-label="Phân trang nhóm thu phí" className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 bg-white text-left" data-testid="charge-category-pagination">
                <AppButton variant="secondary" aria-disabled={catPage <= 1} className={`${mau3SecondaryBtnCls} aria-disabled:cursor-not-allowed aria-disabled:!border-[#d0d7de] aria-disabled:!bg-[#f0f4f5] aria-disabled:!text-[#425466] aria-disabled:hover:!bg-[#f0f4f5] aria-disabled:forced-colors:!border-[GrayText] aria-disabled:forced-colors:!text-[GrayText]`} aria-label={browsePageLabel('prev', catPage - 1, 'nhóm thu phí', catPage <= 1 ? 'first' : undefined)} onClick={() => gotoCatPage(catPage - 1)}>
                  Trang trước
                </AppButton>
                <span ref={pageStatusRef} tabIndex={-1} role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center px-1 py-2 text-sm font-semibold tabular-nums text-[#1f2a33] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline">
                  Trang {catPage.toLocaleString('vi-VN')} / {totalCatPages.toLocaleString('vi-VN')}
                </span>
                <AppButton
                  variant="secondary"
                  aria-disabled={catPage >= totalCatPages}
                  className={`${mau3SecondaryBtnCls} aria-disabled:cursor-not-allowed aria-disabled:!border-[#d0d7de] aria-disabled:!bg-[#f0f4f5] aria-disabled:!text-[#425466] aria-disabled:hover:!bg-[#f0f4f5] aria-disabled:forced-colors:!border-[GrayText] aria-disabled:forced-colors:!text-[GrayText]`}
                  aria-label={browsePageLabel('next', catPage + 1, 'nhóm thu phí', catPage >= totalCatPages ? 'last' : undefined)}
                  onClick={() => gotoCatPage(catPage + 1)}
                >
                  Trang sau
                </AppButton>
              </nav>
            ) : null}
          </>
        )}
      </div>

      {selected ? (
        <section id={panelId} aria-label="Hạng mục thu phí của nhóm đã chọn" className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white p-4 text-left shadow-none sm:p-5" data-testid="charge-items">
          <h2 ref={panelHeadingRef} tabIndex={-1} className="flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 rounded-sm bg-white text-left text-lg font-semibold text-[#1f2a33] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline">
            Hạng mục thu phí — nhóm <span className="font-mono text-sm font-semibold text-[#1f2a33]">{selected.dlCode}</span>
            {/* Vòng 93 S3 a11y: tên nhóm rỗng thành dấu gạch trong
                ngoặc tiêu đề — dấu gạch aria-hidden kèm sr-only nêu
                rõ thiếu tên nhóm như ô bảng vòng 85, tên thật giữ nguyên. */}
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">({selected.dlmc === '—' ? <><span aria-hidden="true">—</span><span className="sr-only">chưa có tên nhóm</span></> : selected.dlmc})</span>
          </h2>
          <p className="mt-1 w-full min-w-0 max-w-none bg-white text-left text-sm text-[#425466]">
            Hạng mục thật từ hệ thống gốc, phân trang phía máy chủ. Bấm “Xem” ở 1 dòng để mở
            trang chi tiết hạng mục.
          </p>
          <ServerPagedBrowse
            key={selected.dlCode}
            apiPath="/api/danh-muc/hang-muc-thu-phi"
            defaultParams={{ code: selected.dlCode }}
            fields={[
              {
                name: 'keyword',
                label: 'Tìm theo tên / mã hạng mục',
                placeholder: 'Ví dụ: 20240613, Sổ khám ngoại trú…',
              },
            ]}
            columns={[
              { key: 'sfxmCode', label: 'Mã hạng mục', field: 'sfxmCode' },
              { key: 'sfxmmc', label: 'Tên hạng mục', field: 'sfxmmc' },
              { key: 'dllx', label: 'Loại hạng mục', field: 'dllx' },
              { key: 'dw', label: 'Đơn vị', field: 'dw' },
              { key: 'dj', label: 'Đơn giá', field: 'dj' },
              { key: 'ybdm', label: 'Mã BHYT', field: 'ybdm' },
            ]}
            rowKeyField="sfxmCode"
            detailHrefPrefix="/danh-muc-thu-phi/"
            pageSize={15}
            caption={`Hạng mục thu phí nhóm ${selected.dlCode}`}
            emptyTitle="Không tìm thấy hạng mục nào"
            emptyDescription="Nhóm này hiện không có hạng mục nào khớp điều kiện tìm, hoặc thử tìm bằng từ khóa khác."
            searchLabel="Tìm hạng mục"
          />
        </section>
      ) : (
        <p role="status" className="mt-6 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-3 text-left text-sm font-medium text-[#003087] shadow-none">
          <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chọn “Xem hạng mục” ở 1 nhóm để xem các hạng mục thu phí thuộc nhóm đó.</span>
        </p>
      )}
    </div>
  );
}
