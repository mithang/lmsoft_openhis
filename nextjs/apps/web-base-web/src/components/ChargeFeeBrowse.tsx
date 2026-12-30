'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createLatestRequest } from '@/lib/latest-request';
import { identityText } from '@/lib/identity-text';
import { parseChargeCategoryRows, type ChargeCategoryRow } from '@/lib/charge-category-rows';
import { AppButton, AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import { ServerPagedBrowse, browsePageLabel } from './ServerPagedBrowse';

/**
 * Trang thu phí (dot-62) — 2 phần, chỉ đọc:
 * (a) bảng nhóm thu phí (`GetChargeCategory` — ít dòng nên phân trang client
 * 10 dòng/trang); bấm 1 nhóm → (b) bảng hạng mục của nhóm đó
 * (`GetChargeItemPage` với `code=sfdlCode`, phân trang server).
 * Bấm 1 hạng mục → trang chi tiết `/danh-muc-thu-phi/[sfxmCode]`.
 * Đủ 4 trạng thái: loading / empty / error / success. Không nút ghi.
 * Vòng 21 S3 premium ocean (senior tự duyệt, mẫu tra cứu HIS/EMR):
 * đầu mục vạch gradient + huy hiệu chỉ đọc, ô tìm có biểu tượng,
 * mã nhóm/mã phiên âm dạng chip, phạm vi ngoại/nội trú dạng huy
 * hiệu chữ, số đếm/phân trang định dạng vi-VN, khung hạng mục của
 * nhóm đã chọn thành thẻ trắng. Chỉ trình bày — không đổi API,
 * nghiệp vụ, route hay data-testid.
 * Vòng 22 S4 a11y: mở panel hạng mục đưa tiêu điểm tới tiêu đề
 * panel (aria-controls nối nút dòng với panel), phân trang nêu
 * trang đích và tới trang biên thì tiêu điểm về dòng trạng
 * thái trang thay vì rơi khi nút bị vô hiệu, xóa từ khóa trả
 * tiêu điểm về ô tìm, tìm xong tiêu điểm về dòng đếm kết quả.
 */

type CategoryRow = ChargeCategoryRow;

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
    <div className="his-crud mt-4" data-testid="charge-fee-browse">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--his-ocean-border)] pb-3">
        <h2 className="flex min-w-0 items-center gap-2.5 text-lg font-semibold text-[var(--his-ocean-deep)]">
          <span aria-hidden="true" className="h-6 w-1.5 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
          Nhóm thu phí
        </h2>
        <span className="inline-flex min-h-[28px] shrink-0 items-center rounded-full bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
          Tra cứu chỉ đọc
        </span>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pendingResultFocusRef.current = true;
          void fetchCategories(keyword);
        }}
        className="relative mt-3 flex flex-col gap-4 overflow-hidden rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
        role="search"
        aria-label="Tìm kiếm nhóm thu phí"
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <label className="flex flex-col gap-1 text-sm font-medium text-[var(--his-ocean-text)]">
          Tìm theo tên / mã nhóm
          <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--his-ocean-primary)]">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
            ref={searchInputRef}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="charge-category-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: 04, Phí xét nghiệm…"
              className="min-h-[44px] w-full min-w-0 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white pl-11 pr-3 text-base text-[var(--his-ocean-text)] outline-none transition placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
            />
          </span>
          <span className="text-xs font-normal leading-relaxed text-[var(--his-ocean-text-muted)]">
            Gõ một phần tên hoặc mã nhóm rồi bấm Tìm nhóm thu phí; chọn Xem hạng mục ở một dòng để xem các hạng mục thuộc nhóm đó.
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          <AppButton type="submit" loading={loading}>
            Tìm nhóm thu phí
          </AppButton>
          {keyword.trim() ? (
            <AppButton
              type="button"
              variant="secondary"
              data-testid="charge-category-clear"
              aria-label="Xóa từ khóa tìm kiếm nhóm thu phí"
              onClick={() => {
                setKeyword('');
                void fetchCategories('');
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

      <div ref={resultRef} tabIndex={-1} className="mt-4 min-w-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]" data-testid="charge-category-result" aria-busy={loading || undefined}>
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
            <p ref={countRef} tabIndex={-1} role="status" aria-live="polite" className="mb-3 inline-flex min-h-[44px] max-w-full flex-wrap items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] border-l-4 border-l-[var(--his-ocean-primary)] px-4 py-2 text-sm font-semibold text-[var(--his-ocean-deep)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]" data-testid="charge-category-count">
              {(categories?.length ?? 0) === 0
                ? 'Không tìm thấy nhóm thu phí nào với điều kiện trên.'
                : `Tìm thấy ${(categories?.length ?? 0).toLocaleString('vi-VN')} nhóm thu phí thật.`}
            </p>
            <p className="his-table-hint">
              <span aria-hidden="true">↔</span>
              Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
            </p>
            <div role="region" aria-label="Bảng nhóm thu phí, cuộn ngang để xem thêm cột" tabIndex={0} className="his-crud-table his-crud-scroll max-w-full overflow-x-auto focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
            <AppTable
              caption="Danh sách nhóm thu phí"
              columns={[
                {
                  key: 'dlCode',
                  header: 'Mã nhóm',
                  render: (r: CategoryRow) =>
                    fmt(r.dlCode) === '—' ? '—' : <span className="inline-flex min-h-[28px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{fmt(r.dlCode)}</span>,
                },
                {
                  key: 'dlmc',
                  header: 'Tên nhóm',
                  render: (r: CategoryRow) => (
                    <span className="font-semibold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]">{fmt(r.dlmc)}</span>
                  ),
                },
                {
                  key: 'py',
                  header: 'Mã phiên âm',
                  render: (r: CategoryRow) =>
                    fmt(r.py) === '—' ? '—' : <span className="inline-flex min-h-[28px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{fmt(r.py)}</span>,
                },
                {
                  key: 'mzzybz',
                  header: 'Ngoại trú / nội trú',
                  render: (r: CategoryRow) =>
                    mzzybzLabel(r.mzzybz) === '—' ? (
                      '—'
                    ) : (
                      <span className="inline-flex min-h-[28px] items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-2.5 py-1 text-xs font-bold text-[var(--his-ocean-header)]">{mzzybzLabel(r.mzzybz)}</span>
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
                    if (!code || code === '—') return '—';
                    const active = selected?.dlCode === code;
                    return (
                      <AppButton
                        variant={active ? 'primary' : 'secondary'}
                        aria-pressed={active}
                        aria-controls={active ? panelId : undefined}
                        aria-label={`${active ? 'Đang xem' : 'Xem'} hạng mục của nhóm ${code}${name && name !== '—' ? ` ${name}` : ''}`}
                        onClick={() => setSelected({ dlCode: code, dlmc: name })}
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
              <nav aria-label="Phân trang nhóm thu phí" className="mt-3 flex flex-wrap items-center gap-2" data-testid="charge-category-pagination">
                <AppButton variant="secondary" aria-disabled={catPage <= 1} className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-label={browsePageLabel('prev', catPage - 1, 'nhóm thu phí', catPage <= 1 ? 'first' : undefined)} onClick={() => gotoCatPage(catPage - 1)}>
                  Trang trước
                </AppButton>
                <span ref={pageStatusRef} tabIndex={-1} role="status" aria-live="polite" aria-current="page" className="inline-flex min-h-[44px] items-center rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-2 text-sm font-semibold tabular-nums text-[var(--his-ocean-header)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
                  Trang {catPage.toLocaleString('vi-VN')} / {totalCatPages.toLocaleString('vi-VN')}
                </span>
                <AppButton
                  variant="secondary"
                  aria-disabled={catPage >= totalCatPages}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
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
        <section id={panelId} aria-label="Hạng mục thu phí của nhóm đã chọn" className="relative mt-6 overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)] sm:p-5 sm:pt-6" data-testid="charge-items">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <h2 ref={panelHeadingRef} tabIndex={-1} className="flex flex-wrap items-center gap-2 rounded-[var(--his-radius-sm)] text-lg font-semibold text-[var(--his-ocean-deep)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
            Hạng mục thu phí — nhóm <span className="inline-flex min-h-[28px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{selected.dlCode}</span>
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">({selected.dlmc})</span>
          </h2>
          <p className="mt-1 text-sm text-[var(--his-ocean-text-muted)]">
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
            emptyDescription="Nhóm này hiện không có hạng mục nào trong dữ liệu mẫu, hoặc thử tìm bằng từ khóa khác."
            searchLabel="Tìm hạng mục"
          />
        </section>
      ) : (
        <p role="status" className="mt-6 flex min-h-[44px] items-center rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm font-medium text-[var(--his-ocean-header)]">
          Chọn “Xem hạng mục” ở 1 nhóm để xem các hạng mục thu phí thuộc nhóm đó.
        </p>
      )}
    </div>
  );
}
