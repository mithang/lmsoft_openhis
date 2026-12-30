'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import type { ChargeItemRow } from './ChargeItemSearch';
import { mzzybzLabelClient } from './ChargeItemSearch';
import { formatCellValue } from '@his-next/i18n';
import { formatViDecimalCell } from '@/lib/culture'; // dot-2544
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2654/2694 X-36
import {
  CodeChip,
  PaginationSummary,
  StatusBadge,
  TableEmptyState,
  TableLoadingState,
} from './PremiumDataTable'; // dot-3300 premium bảng/list

function cell(v: unknown, key?: string): string {
  return formatViDecimalCell(v, key) ?? formatCellValue(v, key);
}

/**
 * dot-2219 (partial-fix171, thay fallback dot-2106): spec .NET
 * BaseDataController.GetMaterialItemPage BusResult<PageResponseRow<
 * List<SysChargeItemVO>>> (service null -> FAIL, không SUCCESS+null)
 * + BFF manage-api PageDataSchema/toCatalogPage và route vat-tu:
 * data mảng dòng object, total safe-integer >=0, page đúng trang
 * đã xin, rows.length=min(pageSize,max(0,total-(page-1)*pageSize)),
 * totalPages=max(1,ceil(total/pageSize)). Lệch invariant -> null
 * để UI báo lỗi tường minh, thay lọc lặng dòng rác / Math.max
 * nâng total / lùi total theo số dòng. Rỗng thật demo
 * total=0/rows=[]/page=1/totalPages=1 và trang vượt cuối
 * rows=[]/total>0 giữ nguyên; field nullable giữ nguyên.
 */
export function materialPageState(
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
  if (!data.every((r) => !!r && typeof r === 'object' && !Array.isArray(r))) return null;
  const derivedPages = Math.max(1, Math.ceil(validTotal / size));
  if (validPage !== wanted) return null;
  const expectedRows = Math.min(size, Math.max(0, validTotal - (validPage - 1) * size));
  if (data.length !== expectedRows) return null;
  if (totalPages !== derivedPages) return null;
  return { rows: data as ChargeItemRow[], total: validTotal, page: validPage, totalPages: derivedPages };
}

/**
 * Danh mục vật tư (dot-81 #81).
 * Bảng qua BFF /api/danh-muc/vat-tu ← WebAPI.Manage 8016 `GetMaterialItemPage`
 * (app-token PDS → API.Manage), phân trang server-side. Chỉ đọc.
 * Demo total 0 (sfdlCode='18', không có vật tư) — endpoint chạy đúng (code 10000)
 * nên trang hiện empty-state trung thực "chưa có dữ liệu vật tư trên demo
 * (sfdlCode=18, 0 dòng)", không bịa số. KHÔNG dùng GetMaterialItemList
 * (quirk vendor: keyword rỗng → LIKE NULL → 0 dòng).
 */
export function MaterialSearch() {
  const [keyword, setKeyword] = useState('');
  // dot-1962: từ khoa đã ap dung (nút Tìm) tách khỏi draft;
  // chuyển trang dung applied, sửa o nhập chưa tìm không đổi lọc.
  const [appliedKeyword, setAppliedKeyword] = useState('');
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

  const load = useCallback(async (kw: string, p: number) => {
    const seq = ++seqRef.current;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    setPage(p); // dot-2694 X-36: nhãn loading nói đúng trang đang xin
    try {
      let wanted = p;
      for (;;) {
        const res = await fetch(
          `/api/danh-muc/vat-tu?keyword=${encodeURIComponent(kw)}&page=${wanted}&pageSize=20`,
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
              : `Không tải được danh sách vật tư (HTTP ${res.status})`,
          );
          setRows(null);
        } else {
          const pageState = materialPageState(json.data, json.total, json.page, json.totalPages, wanted);
          if (pageState === null) {
            // dot-2219: payload lệch invariant BFF/.NET -> lỗi tường minh.
            setError('Dữ liệu vật tư không đúng định dạng, vui lòng thử lại');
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
    void load('', 1);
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
    void load(keyword.trim(), 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    pendingFocusRef.current = true;
    focusTargetRef.current =
      p > page
        ? { id: 'material-search-next', fallbackId: 'material-search-prev' }
        : { id: 'material-search-prev', fallbackId: 'material-search-next' };
    focusArmedRef.current = false;
    void load(appliedKeyword, p);
  }

  return (
    <div className="w-full min-w-0 space-y-4">
      <form
        role="search"
        aria-label="Tìm vật tư"
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm vật tư (tên / mã)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: bông, gạc"
            className="min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm vật tư"
            data-testid="material-search-keyword"
          />
        </label>
        <AppButton type="submit" disabled={loading} aria-controls="material-search-results">
          Tìm kiếm
        </AppButton>
      </form>

      <div
        id="material-search-results"
        ref={resultsRef}
        role="region"
        aria-label="Kết quả tra cứu vật tư"
        tabIndex={-1}
        data-testid="material-search-board"
      >
        {/* dot-2694 X-36: nhãn đếm aria-live bền vững 3 trạng thái
            (loading/lỗi/rỗng-thật), không unmount theo section rows>0. */}
        <p className="his-table-count mb-3" data-testid="material-search-count" aria-live="polite">
          {pagedCountStateLabel({
            loading: loading || !searched,
            error: error ?? '',
            total: searched && !error ? total : null,
            unit: 'vật tư',
            page,
            totalPages: searched && !error ? totalPages : null,
          })}
        </p>
        {loading && (
          <TableLoadingState data-testid="material-search-loading" label="Đang tải dữ liệu…" />
        )}
        {!loading && error && (
          <p data-testid="material-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <TableEmptyState
            data-testid="material-search-empty"
            title="Không tìm thấy vật tư nào khớp điều kiện lọc hiện tại. Thử xóa từ khóa hoặc đổi điều kiện lọc rồi tìm lại."
          />
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách vật tư" className="his-table-card rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng kết quả tra cứu vật tư (cuộn ngang)">
              <table className="w-full min-w-[900px] text-left text-sm">
                <caption className="sr-only">Kết quả tra cứu vật tư</caption>
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th scope="col" className="px-4 py-3 font-medium">Mã vật tư</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tên vật tư</th>
                    <th scope="col" className="px-4 py-3 font-medium">Nhóm thu phí</th>
                    <th scope="col" className="px-4 py-3 font-medium">Đơn vị</th>
                    <th scope="col" className="px-4 py-3 font-medium">Đơn giá</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tự trả</th>
                    <th scope="col" className="px-4 py-3 font-medium">Ngoại / nội trú</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={`${row.sfxmId ?? row.sfxmCode ?? row.sfxmmc}-${i}`}
                      className="border-b border-slate-100 last:border-0"
                      data-testid="material-search-row"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700"><CodeChip label={cell(row.sfxmCode)} /></td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.sfxmmc)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">
                        {cell(row.sfdlCode)}
                        {row.dllx ? ` — ${row.dllx}` : ''}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.dw)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.dj, 'dj')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        Tính chất tự trả {cell(row.zfxz)} · Tỷ lệ tự trả {cell(row.zfbl, 'zfbl')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        <StatusBadge label={mzzybzLabelClient(row.mzzybz)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-4 py-3">
              <nav aria-label="Phân trang vật tư" className="flex items-center gap-2">
                <AppButton type="button" id="material-search-prev" disabled={loading || page <= 1} aria-controls="material-search-results" onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <PaginationSummary page={page} totalPages={totalPages} />
                <AppButton
                  type="button"
                  id="material-search-next"
                  disabled={loading || page >= totalPages}
                  aria-controls="material-search-results"
                  onClick={() => gotoPage(page + 1)}
                >
                  Trang sau
                </AppButton>
              </nav>
            </div>
          </section>
        )}
        {!loading && !error && !searched && (
          <TableLoadingState data-testid="material-search-initial-loading" label="Đang tải danh sách vật tư…" />
        )}
      </div>

      <p className="text-xs text-slate-500">
        Nguồn: danh mục vật tư từ hệ thống gốc — chỉ đọc.
      </p>
    </div>
  );
}
