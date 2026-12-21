'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppButton } from '@his-next/ui-web';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
import { formatCellValue } from '@his-next/i18n';
import { identityText } from '@/lib/identity-text';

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
  // dot-1962: gia tri dem/trang dem hien nguyen van/o trong.
  const s = formatCellValue(v, key).trim();
  return s || '—';
}

/** Nhãn ngoại/nội trú — khớp BFF `mzzybzLabel` (0 chung / 1 ngoại trú / 2 nội trú). */
export function mzzybzLabelClient(code: string | null | undefined): string {
  // dot-1962: ma dem trang (' 1 ') truoc day rot nhan hien ma tho.
  const c = (code ?? '').trim();
  if (c === '0') return 'Chung';
  if (c === '1') return 'Ngoại trú';
  if (c === '2') return 'Nội trú';
  return cell(c);
}

/**
 * dot-2106 (partial-fix61): total/page/totalPages trần còn sót mẫu
 * dot-2104/2105 — Infinity (JSON 1e999)/âm/lẻ/chuỗi/1e21 thành phân
 * trang giả, dòng null/số/chuỗi/mảng lồng crash render.
 * BFF total int>=0 + totalPages = ceil(total/pageSize) nên total chỉ
 * nhận safe-integer >=0 (còn lại lùi số dòng object thật, khi đó mới
 * tin totalPages safe-integer >=1), totalPages suy lại từ total thật,
 * page kẹp [1, totalPages], hỏng lùi trang đã xin. pageSize=20.
 */
export function chargeItemPageState(
  data: unknown,
  total: unknown,
  page: unknown,
  totalPages: unknown,
  requestedPage: unknown,
  pageSize = 20,
): { rows: ChargeItemRow[]; total: number; page: number; totalPages: number } {
  const rows = Array.isArray(data)
    ? data.filter(
        (r): r is ChargeItemRow => !!r && typeof r === 'object' && !Array.isArray(r),
      )
    : [];
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const size = safeInt(pageSize, 1) ?? 20;
  const validTotal = safeInt(total, 0);
  const guardedTotal = validTotal !== null ? Math.max(validTotal, rows.length) : rows.length;
  const derivedPages = Math.max(1, Math.ceil(guardedTotal / size));
  const guardedPages =
    validTotal !== null ? derivedPages : (safeInt(totalPages, 1) ?? derivedPages);
  const wanted = safeInt(page, 1) ?? safeInt(requestedPage, 1) ?? 1;
  return {
    rows,
    total: guardedTotal,
    page: Math.min(wanted, guardedPages),
    totalPages: guardedPages,
  };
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
  // dot-1962: loc da ap dung tach khoi draft (chuyen trang
  // khong keo tu khoa/nhom chua bam Tim). Select nhom chi la
  // draft nhu form goc bam Tim moi loc.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedCategory, setAppliedCategory] = useState('');
  const [categories, setCategories] = useState<ChargeCategoryRow[]>([]);
  const [rows, setRows] = useState<ChargeItemRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/danh-muc/nhom-thu-phi')
      .then(async (res) => {
        const json = (await res.json()) as { ok: boolean; data?: ChargeCategoryRow[] };
        // dot-2106: dòng nhóm null/số/mảng lồng crash c.dlCode render.
        if (!cancelled && res.ok && json.ok === true && Array.isArray(json.data))
          setCategories(
            json.data.filter(
              (c): c is ChargeCategoryRow => !!c && typeof c === 'object' && !Array.isArray(c),
            ),
          );
      })
      .catch(() => {
        // Lọc nhóm là phụ trợ — lỗi tải nhóm không chặn bảng hạng mục.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (kw: string, cat: string, p: number) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/danh-muc/thu-phi?keyword=${encodeURIComponent(kw)}&category=${encodeURIComponent(cat)}&page=${p}&pageSize=20`,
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
        const pageState = chargeItemPageState(json.data, json.total, json.page, json.totalPages, p);
        setRows(pageState.rows);
        setTotal(pageState.total);
        setPage(pageState.page);
        setTotalPages(pageState.totalPages);
      }
      setSearched(true);
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows(null);
      setSearched(true);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('', '', 1);
  }, [load]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setAppliedKeyword(keyword.trim());
    setAppliedCategory(category);
    void load(keyword.trim(), category, 1);
  }

  function gotoPage(p: number) {
    if (p < 1 || p > totalPages || p === page) return;
    void load(appliedKeyword, appliedCategory, p);
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={onSearch}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
      >
        <label className="min-w-0 flex-1 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Tìm hạng mục (tên / mã)
          </span>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ví dụ: So kham, 20240613"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Từ khóa tìm hạng mục thu phí"
            data-testid="charge-item-search-keyword"
          />
        </label>
        <label className="min-w-0 basis-64">
          <span className="mb-1 block text-sm font-medium text-slate-700">Nhóm thu phí</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            aria-label="Lọc theo nhóm thu phí"
            data-testid="charge-item-search-category"
          >
            <option value="">Tất cả nhóm ({categories.length || '…'})</option>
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
        <AppButton type="submit" disabled={loading}>
          Tìm kiếm
        </AppButton>
      </form>

      <div data-testid="charge-item-search-board">
        {loading && <p data-testid="charge-item-search-loading">Đang tải dữ liệu…</p>}
        {!loading && error && (
          <p data-testid="charge-item-search-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && searched && (!rows || rows.length === 0) && (
          <p data-testid="charge-item-search-empty">
            Không tìm thấy hạng mục thu phí nào với điều kiện đã nhập.
          </p>
        )}
        {!loading && !error && rows && rows.length > 0 && (
          <section aria-label="Danh sách hạng mục thu phí" className="rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-3 font-medium">Mã hạng mục</th>
                    <th className="px-4 py-3 font-medium">Tên hạng mục</th>
                    <th className="px-4 py-3 font-medium">Nhóm thu phí</th>
                    <th className="px-4 py-3 font-medium">Đơn vị</th>
                    <th className="px-4 py-3 font-medium">Đơn giá</th>
                    <th className="px-4 py-3 font-medium">Tự trả</th>
                    <th className="px-4 py-3 font-medium">Ngoại / nội trú</th>
                    <th className="px-4 py-3 font-medium">
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={`${row.sfxmId ?? row.sfxmCode ?? row.sfxmmc}-${row.dllx ?? ''}-${i}`}
                      className="border-b border-slate-100 last:border-0"
                      data-testid="charge-item-search-row"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.sfxmCode)}</td>
                      <td className="break-words px-4 py-3 font-medium text-slate-900">{cell(row.sfxmmc)}</td>
                      <td className="break-words px-4 py-3 text-slate-700">
                        {cell(row.sfdlCode)}
                        {identityText(row.dllx) ? ` — ${identityText(row.dllx)}` : ''}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.dw)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{cell(row.dj, 'dj')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        Tính chất tự trả {cell(row.zfxz)} · Tỷ lệ tự trả {cell(row.zfbl)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {mzzybzLabelClient(row.mzzybz)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link prefetch={false}
                          href={`/du-lieu-co-ban/danh-muc-thu-phi/${encodeURIComponent(identityText(row.sfxmCode))}`}
                          className="font-medium text-teal-700 hover:underline"
                          data-testid="charge-item-search-detail-link"
                        >
                          Xem chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
              <p className="text-sm text-slate-600" data-testid="charge-item-search-count">
                Tổng {total} hạng mục — trang {page}/{totalPages}
              </p>
              <div className="flex items-center gap-2">
                <AppButton type="button" disabled={loading || page <= 1} onClick={() => gotoPage(page - 1)}>
                  Trang trước
                </AppButton>
                <AppButton
                  type="button"
                  disabled={loading || page >= totalPages}
                  onClick={() => gotoPage(page + 1)}
                >
                  Trang sau
                </AppButton>
              </div>
            </div>
          </section>
        )}
        {!loading && !error && !searched && (
          <p className="text-sm text-slate-600">Đang tải danh sách hạng mục thu phí…</p>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Nguồn: danh mục phí từ hệ thống gốc — chỉ đọc. Tên hạng mục hiển thị
        đúng dữ liệu gốc (chưa dịch). Cùng một mã hạng mục có thể lặp nhiều dòng do join nhiều loại
        thu phí. Nhóm thu phí lọc theo mã sfdlCode — một số nhóm trong danh sách 57 nhóm (vd 104)
        không có hạng mục nào mang mã đó nên lọc ra 0 dòng (hiện trung thực).
      </p>
    </div>
  );
}
