'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
import { formatCellValue } from '@his-next/i18n';
import { formatViDecimalCell } from '@/lib/culture'; // dot-2544
import { identityText } from '@/lib/identity-text';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2654/2694 X-36
import {
  CodeChip,
  PaginationSummary,
  StatusBadge,
  TableEmptyState,
  TableLoadingState,
} from './PremiumDataTable';

/** 1 hạng mục thu phí — đúng field WebAPI.Manage `GetChargeItemPage` trả (SysChargeItemVO). */
export interface ChargeItemRow {
  sfxmId?: number | null;
  sfxmCode?: string | null;
  sfxmmc?: string | null;
  sfdlCode?: string | null;
  py?: string | null;
  dw?: string | null;
  dj?: number | null;
  zfbl?: number | null;
  zfxz?: string | null;
  mzzybz?: string | null;
  dllx?: string | null;
  [key: string]: unknown;
}

export interface ChargeCategoryRow {
  dlId?: number | null;
  dlCode?: string | null;
  dlmc?: string | null;
  mzzybz?: string | null;
  [key: string]: unknown;
}

function cell(v: unknown, key?: string): string {
  // dot-1962: gia tri đệm/trắng đệm hiện nguyên van/o trong.
  const s = (formatViDecimalCell(v, key) ?? formatCellValue(v, key)).trim();
  return s || '—';
}

/** Nhãn ngoại/nội trú — khớp BFF `mzzybzLabel` (0 chung / 1 ngoại trú / 2 nội trú). */
export function mzzybzLabelClient(code: string | null | undefined): string {
  // dot-1962: mã đệm trắng (' 1 ') trước đây rot nhãn hiện mã tho.
  const c = (code ?? '').trim();
  if (c === '0') return 'Chung';
  if (c === '1') return 'Ngoại trú';
  if (c === '2') return 'Nội trú';
  return cell(c);
}

/**
 * dot-2217 (partial-fix169, thay fallback dot-2106): spec .NET
 * BaseDataController.GetChargeItemPage BusResult<PageResponseRow<
 * List<SysChargeItemVO>>> (service null -> FAIL, không SUCCESS+null)
 * + BFF manage-api PageDataSchema/toCatalogPage và route thu-phi:
 * data là mảng dòng object, total safe-integer >=0,
 * rows.length = min(pageSize, max(0,total-(page-1)*pageSize)),
 * page đúng trang đã xin, totalPages = max(1,ceil(total/pageSize)).
 * Payload lệch bất kỳ invariant nào là upstream/BFF hỏng -> null để
 * UI báo lỗi tường minh, thay lọc lặng dòng rác / total lùi số dòng
 * / kẹp trang thành danh sách thiếu dòng + tổng giả thành công.
 * Rỗng thật total=0/rows=[]/page=1/totalPages=1 và trang vượt cuối
 * rows=[]/total>0 giữ nguyên; field nullable trong dòng giữ nguyên.
 */
export function chargeItemPageState(
  data: unknown,
  total: unknown,
  page: unknown,
  totalPages: unknown,
  requestedPage: unknown,
  pageSize = 20,
): { rows: ChargeItemRow[]; total: number; page: number; totalPages: number } | null {
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(pageSize, 1);
  const validTotal = safeInt(total, 0);
  const validPage = safeInt(page, 1);
  const wanted = safeInt(requestedPage, 1);
  if (!Array.isArray(data) || size === null || validTotal === null || validPage === null || wanted === null)
    return null;
  if (validPage !== wanted) return null;
  if (!data.every((r) => !!r && typeof r === 'object' && !Array.isArray(r))) return null;
  const expectedRows = Math.min(size, Math.max(0, validTotal - (validPage - 1) * size));
  if (data.length !== expectedRows) return null;
  const derivedPages = Math.max(1, Math.ceil(validTotal / size));
  if (totalPages !== derivedPages) return null;
  return { rows: data as ChargeItemRow[], total: validTotal, page: validPage, totalPages: derivedPages };
}

/**
 * dot-2217: nhóm thu phí — .NET GetChargeCategory
 * BusResult<List<SysChargeCategoryVO>> (null -> FAIL), dlCode/dlmc
 * [Required] string; BFF route nhom-thu-phi trả total=data.length.
 * Trước đây client lọc lặng dòng rác + nuốt lỗi fetch thành danh
 * sách nhóm rỗng giả. Lệch spec -> null để UI báo lỗi tường minh
 * (bảng hạng mục vẫn tải, không bịa nhóm); rỗng thật [] giữ nguyên.
 */
export function chargeCategoriesOf(json: unknown): ChargeCategoryRow[] | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const j = json as { ok?: unknown; data?: unknown; total?: unknown };
  if (j.ok !== true || !Array.isArray(j.data) || j.total !== j.data.length) return null;
  const valid = j.data.every(
    (c) =>
      !!c &&
      typeof c === 'object' &&
      !Array.isArray(c) &&
      typeof (c as ChargeCategoryRow).dlCode === 'string' &&
      ((c as ChargeCategoryRow).dlCode as string).trim() !== '' &&
      typeof (c as ChargeCategoryRow).dlmc === 'string' &&
      ((c as ChargeCategoryRow).dlmc as string).trim() !== '',
  );
  return valid ? (j.data as ChargeCategoryRow[]) : null;
}

/**
 * Danh mục hạng mục thu phí (dot-81 #81).
 * Bảng qua BFF /api/danh-muc/thu-phi ← WebAPI.Manage 8016 `GetChargeItemPage`
 * (app-token PDS → API.Manage). Tìm theo tên/mã, lọc theo nhóm thu phí
 * (57 nhóm từ BFF /api/danh-muc/nhom-thu-phi), phân trang server-side.
 * Chỉ đọc; đủ 4 trạng thái loading / không tìm thấy / lỗi / có dữ liệu.
 * KHÔNG dùng GetChargeItemList (quirk vendor: keyword rỗng → LIKE NULL → 0 dòng).
 * Tên hạng mục hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa dịch).
 * Lưu ý dữ liệu thật: cùng sfxmCode có thể lặp nhiều dòng (join nhiều dllx);
 * nhóm 104 ("Phi xet nghiem") trả 0 dòng vì không có hạng mục nào mang
 * sfdlCode 104 — hiện 0 dòng trung thực, không suy ra nhóm.
 */
export function ChargeItemSearch() {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  // dot-1962: lọc đã ap dung tách khỏi draft (chuyển trang
  // không kéo từ khoa/nhóm chưa bấm Tìm). Select nhóm chi là
  // draft như form gốc bấm Tìm mới lọc.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedCategory, setAppliedCategory] = useState('');
  const [categories, setCategories] = useState<ChargeCategoryRow[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [rows, setRows] = useState<ChargeItemRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);
  // dot-2718 (review131 X-21): board kết quả là landmark đích
  // aria-controls của submit/phân trang + đích trả focus khi
  // nút đang focus bị disabled lúc tải làm focus rơi BODY.
  const resultsRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef(false);
  // dot-2740 (review135 X-21): focus phân trang trả về nút gốc
  // (mẫu Catalog dot-2712/Diagnose dot-2734) thay vì board —
  // focusTargetRef = nút gốc + nút kề, null = trả về board
  // (tìm kiếm); focusArmedRef = đã qua chu kỳ loading thật;
  // loadingRef đồng bộ trong load().
  const focusTargetRef = useRef<{ id: string; fallbackId: string } | null>(null);
  const focusArmedRef = useRef(false);
  const loadingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/danh-muc/nhom-thu-phi')
      .then(async (res) => {
        const json: unknown = await res.json().catch(() => null);
        if (cancelled) return;
        const cats = res.ok ? chargeCategoriesOf(json) : null;
        if (cats === null) {
          // dot-2217: lỗi nhóm hiện tường minh, không rỗng giả;
          // bảng hạng mục vẫn tải độc lập.
          const msg =
            json && typeof json === 'object' && typeof (json as { error?: unknown }).error === 'string'
              ? ((json as { error: string }).error.trim() || null)
              : null;
          setCategoryError(msg ?? `Không tải được danh sách nhóm thu phí (HTTP ${res.status})`);
          return;
        }
        setCategories(cats);
        setCategoriesLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setCategoryError('Không kết nối được máy chủ để tải nhóm thu phí');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (kw: string, cat: string, p: number) => {
    const seq = ++seqRef.current;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    setPage(p); // dot-2694 X-36: nhãn loading nói đúng trang đang xin
    try {
      let wanted = p;
      for (;;) {
        const res = await fetch(
          `/api/danh-muc/thu-phi?keyword=${encodeURIComponent(kw)}&category=${encodeURIComponent(cat)}&page=${wanted}&pageSize=20`,
        );
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          data?: ChargeItemRow[];
          total?: number;
          page?: number;
          totalPages?: number;
        };
        if (seq !== seqRef.current) return;
        if (!res.ok || json.ok !== true || !Array.isArray(json.data)) {
          // dot-2106: error object/mảng qua ?? thành '[object Object]'.
          setError(
            typeof json.error === 'string' && json.error.trim()
              ? json.error.trim()
              : `Không tải được danh sách hạng mục thu phí (HTTP ${res.status})`,
          );
          setRows(null);
        } else {
          const pageState = chargeItemPageState(json.data, json.total, json.page, json.totalPages, wanted);
          if (pageState === null) {
            // dot-2217: payload lệch invariant BFF/.NET -> lỗi tường minh.
            setError('Dữ liệu hạng mục thu phí không đúng định dạng, vui lòng thử lại');
            setRows(null);
          } else {
            // dot-2654 X-36: trang vượt cuối khi dữ liệu thu hẹp
            // -> kẹp về trang cuối thật + tải lại, không hiện rỗng
            // giả "không tìm thấy" + mất pager (mẫu dot-2648).
            const clamped = clampedPagedPage(wanted, pageState.totalPages);
            if (clamped < wanted) {
              wanted = clamped;
              continue;
            }
            setRows(pageState.rows);
            setTotal(pageState.total);
            setPage(pageState.page);
            setTotalPages(pageState.totalPages);
          }
        }
        break;
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load('', '', 1);
  }, [load]);

  // dot-2740 (review135 X-21): chỉ trả focus khi đã rơi về
  // BODY sau tìm/đổi trang — không cướp focus nếu người dùng
  // đã tab đi nơi khác, không chạy ở tải đầu. Pending chỉ
  // tiêu sau chu kỳ loading thật (armed; đường lọc client
  // Medicine arm sẵn ở handler), hoãn qua microtask kiểm tra
  // lại loadingRef để chu kỳ tải mới giữ pending chờ. Đích
  // phân trang: nút gốc enabled → nút kề enabled → board
  // (lỗi/rỗng nav unmount); tìm kiếm về board.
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
  }, [loading, page, rows]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    pendingFocusRef.current = true;
    focusTargetRef.current = null;
    focusArmedRef.current = false;
    setAppliedKeyword(keyword.trim());
    setAppliedCategory(category);
    void load(keyword.trim(), category, 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    pendingFocusRef.current = true;
    focusTargetRef.current =
      p > page
        ? { id: 'charge-item-search-next', fallbackId: 'charge-item-search-prev' }
        : { id: 'charge-item-search-prev', fallbackId: 'charge-item-search-next' };
    focusArmedRef.current = false;
    void load(appliedKeyword, appliedCategory, p);
  }

  return (
    <div className="w-full max-w-none space-y-4">
      <form
        role="search"
        aria-label="Tìm hạng mục thu phí"
        onSubmit={onSearch}
        className="flex w-full flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:p-6"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm hạng mục (tên / mã)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: So kham, 20240613"
            className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#003087] focus:outline-none focus:ring-2 focus:ring-[#003087]/20"
            aria-label="Từ khóa tìm hạng mục thu phí"
            data-testid="charge-item-search-keyword"
          />
        </label>
        <label className="min-w-0 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">Nhóm thu phí</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#003087] focus:outline-none focus:ring-2 focus:ring-[#003087]/20"
            aria-label="Lọc theo nhóm thu phí"
            data-testid="charge-item-search-category"
          >
            <option value="">Tất cả nhóm ({categoriesLoaded ? categories.length : '…'})</option>
            {dedupeDropdownOptions(
              categories.map((c) => {
                // dot-2106: dlCode/dlmc số/object crash .trim / hiện thô.
                const code = typeof c.dlCode === 'string' ? c.dlCode.trim() : '';
                const name = typeof c.dlmc === 'string' ? c.dlmc.trim() : '';
                return { value: code, label: name ? `${code} — ${name}` : code };
              }),
            ).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <AppButton type="submit" disabled={loading} aria-controls="charge-item-search-results">
          Tìm kiếm
        </AppButton>
      </form>

      {categoryError && (
        <p data-testid="charge-item-category-error" role="alert" className="break-words text-sm text-red-700">
          {categoryError}
        </p>
      )}

      <div
        id="charge-item-search-results"
        ref={resultsRef}
        role="region"
        aria-label="Kết quả tra cứu hạng mục thu phí"
        tabIndex={-1}
        data-testid="charge-item-search-board"
      >
        {/* dot-2694 X-36: nhãn đếm aria-live bền vững 3 trạng thái
            (loading/lỗi/rỗng-thật), không unmount theo section rows>0. */}
        <p className="mb-3 text-sm font-semibold text-slate-800" data-testid="charge-item-search-count" aria-live="polite">
          {pagedCountStateLabel({
            loading: loading || !searched,
            error: error ?? '',
            total: searched && !error ? total : null,
            unit: 'hạng mục',
            page,
            totalPages: searched && !error ? totalPages : null,
          })}
        </p>
        {loading && (
          <TableLoadingState data-testid="charge-item-search-loading" label="Đang tải dữ liệu…" />
        )}
        {!loading && error && (
          <p data-testid="charge-item-search-error" role="alert" className="break-words text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <TableEmptyState
            data-testid="charge-item-search-empty"
            title="Không tìm thấy hạng mục thu phí nào với điều kiện đã nhập."
          />
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách hạng mục thu phí" className="w-full max-w-none overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng kết quả tra cứu hạng mục thu phí (cuộn ngang)">
              <table className="w-full min-w-[900px] text-left text-sm">
                <caption className="sr-only">Kết quả tra cứu hạng mục thu phí</caption>
                <thead>
                  <tr className="bg-[#003087] text-white">
                    <th scope="col" className="px-4 py-3 font-medium">Mã hạng mục</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tên hạng mục</th>
                    <th scope="col" className="px-4 py-3 font-medium">Nhóm thu phí</th>
                    <th scope="col" className="px-4 py-3 font-medium">Đơn vị</th>
                    <th scope="col" className="px-4 py-3 font-medium">Đơn giá</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tự trả</th>
                    <th scope="col" className="px-4 py-3 font-medium">Ngoại / nội trú</th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={`${row.sfxmId ?? row.sfxmCode ?? row.sfxmmc}-${row.dllx ?? ''}-${i}`}
                      className="border-b border-slate-200 last:border-0 even:bg-slate-50 hover:bg-slate-50"
                      data-testid="charge-item-search-row"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700"><CodeChip label={cell(row.sfxmCode)} /></td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.sfxmmc)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">
                        {cell(row.sfdlCode)}
                        {identityText(row.dllx) ? ` — ${identityText(row.dllx)}` : ''}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.dw)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.dj, 'dj')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        Tính chất tự trả {cell(row.zfxz)} · Tỷ lệ tự trả {cell(row.zfbl, 'zfbl')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        <StatusBadge label={mzzybzLabelClient(row.mzzybz)} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link prefetch={false}
                          href={`/du-lieu-co-ban/danh-muc-thu-phi/${encodeURIComponent(identityText(row.sfxmCode))}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end font-semibold text-[#003087] hover:underline"
                          data-testid="charge-item-search-detail-link"
                          aria-label={`Xem chi tiết hạng mục ${identityText(row.sfxmCode)}`}
                        >
                          Xem chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-4 py-3">
              <nav aria-label="Phân trang hạng mục thu phí" className="flex max-w-full flex-wrap items-center justify-end gap-2">
                <AppButton type="button" id="charge-item-search-prev" disabled={loading || page <= 1} aria-controls="charge-item-search-results" onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <PaginationSummary page={page} totalPages={totalPages} />
                <AppButton
                  type="button"
                  id="charge-item-search-next"
                  disabled={loading || page >= totalPages}
                  aria-controls="charge-item-search-results"
                  onClick={() => gotoPage(page + 1)}
                >
                  Trang sau
                </AppButton>
              </nav>
            </div>
          </section>
        )}
        {!loading && !error && !searched && (
          <TableLoadingState data-testid="charge-item-search-initial-loading" label="Đang tải danh sách hạng mục thu phí…" />
        )}
      </div>

      <p className="text-xs text-slate-600">
        Nguồn: danh mục phí từ hệ thống gốc — chỉ đọc. Tên hạng mục hiển thị
        đúng dữ liệu gốc (chưa dịch). Cùng một mã hạng mục có thể lặp nhiều dòng do join nhiều loại
        thu phí. Nhóm thu phí lọc theo mã sfdlCode — một số nhóm trong danh sách 57 nhóm (vd 104)
        không có hạng mục nào mang mã đó nên lọc ra 0 dòng (hiện trung thực).
      </p>
    </div>
  );
}
