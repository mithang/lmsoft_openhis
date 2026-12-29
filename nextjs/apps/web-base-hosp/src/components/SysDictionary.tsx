'use client';

import {
  PremiumIcon,
  PremiumKpiStrip,
  PremiumStateIcon,
} from '@/components/premium-he-thong';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cellText } from '@/lib/sys-dictionary';
import {
  sysDictionaryPageState,
  type SysDictionaryGroupSummary,
  type SysDictionaryItem,
  type SysDictionaryPage,
} from '@/lib/sys-dictionary-page';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2694 X-36
import {
  CodeChip,
  PaginationSummary,
  StatusBadge,
  TableEmptyState,
  TableLoadingState,
} from './PremiumDataTable'; // dot-3300 premium bảng/list

const PAGE_SIZE = 15;

type GroupSummary = SysDictionaryGroupSummary;
type DictItem = SysDictionaryItem;

/**
 * Từ điển dùng chung Base HOSP chỉ-đọc (dot-127 #140, copy mẫu PDS dot-121 #133) — dữ liệu thật qua BFF
 * /api/tu-dien (BaseAPI GetItemDetailsList, probe 72 loại / 388 mục).
 * Mức 1: bảng loại (mã hệ thống nguyên văn + số mục), tìm kiếm theo loại
 * hoặc tên/mã mục. Mức 2: bấm "Xem mục" → bảng mục {name, code, zt} của
 * loại đó. Phân trang server-side cả 2 mức; bảng cuộn ngang trong khung
 * để không tràn trang ở mobile. Không nút ghi — sửa từ điển chờ ghi #1.
 */
export function SysDictionary({ initialType = null }: { initialType?: string | null } = {}) {
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(initialType ? initialType : null);
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<SysDictionaryPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  // dot-2724 (review132 X-21): board kết quả là landmark đích
  // aria-controls của tìm/back/xem mục/phân trang + đích trả
  // focus khi nút đang focus unmount lúc tải làm focus rơi BODY.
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

  const load = useCallback(async (kw: string, type: string | null, p: number) => {
    const seq = ++seqRef.current;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE) });
      if (type) qs.set('type', type);
      else if (kw) qs.set('keyword', kw);
      const r = await fetch(`/api/tu-dien?${qs}`);
      const json = (await r.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
      } | null;
      if (seq !== seqRef.current) return;
      if (!json || json.ok !== true) {
        // dot-2107: error ''/trắng/object qua ?? chặn fallback/hiện thô.
        setError(
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'Không tải được từ điển dùng chung',
        );
        setRes(null);
      } else {
        // dot-2186: payload lệch spec paginateRows/groupSummaries/
        // SysItemDetailSchema (dòng rác, total/count/totalPages hỏng
        // hoặc không khớp slice) -> lỗi tường minh, không lọc lặng/
        // lùi tổng như dot-2107. Rỗng thật và trang vượt cuối vẫn
        // hợp lệ (lib/sys-dictionary-page.ts).
        const pageState = sysDictionaryPageState(json, p, PAGE_SIZE, type);
        if (!pageState) {
          setError('Dữ liệu từ điển trả về không đúng định dạng');
          setRes(null);
        } else {
          setRes(pageState);
          // dot-2651 X-36: trang vượt cuối khi dữ liệu thu hẹp ->
          // kẹp về trang cuối thật, effect tải lại (nhãn trang
          // đang tải bị branch loading che, không hiện 2/1).
          const clamped = clampedPagedPage(p, pageState.totalPages);
          if (clamped < p) setPage(clamped);
        }
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRes(null);
    } finally {
      if (seq === seqRef.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(applied, selectedType, page);
  }, [applied, selectedType, page, load]);

  // dot-2734 (review134 X-21): chỉ trả focus khi đã rơi về
  // BODY sau tìm/mở loại/quay lại/đổi trang — không cướp focus
  // nếu người dùng đã tab đi nơi khác (submit còn mounted giữ
  // focus), không chạy ở tải đầu. dot-2724 tiêu pending ngay ở
  // commit đổi page (loading còn false, nút còn focus) nên khi
  // bảng+nav unmount lúc tải, focus rơi BODY không ai trả
  // (FAIL vòng 133): nay pending chỉ tiêu sau khi effect đã
  // thấy loading=true (armed), và hoãn qua microtask kiểm tra
  // lại loadingRef để chu kỳ tải mới (kẹp trang cuối) giữ
  // pending chờ thay vì trả focus sớm. Đích phân trang: nút
  // gốc enabled → nút kề enabled → board (mẫu Catalog
  // dot-2712); tìm/mở loại/quay lại trả về board.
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
  }, [loading, page, res, selectedType]);

  const totalPages = res?.totalPages ?? 1;

  return (
    <div className="his-surface mt-5 border-t-4 border-t-[#0A5C8C]">
      {selectedType === null ? (
        <form
          role="search"
          aria-label="Tìm từ điển"
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#E3F0F7] bg-gradient-to-br from-[#F4F9FC]/80 via-white to-[#F4F9FC]/50 p-4 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            const q = keyword.trim();
            // dot-2734: tìm lại đúng từ khóa ở trang 1 không
            // kích hoạt tải — không đặt pending treo.
            if (q !== applied || page !== 1) {
              pendingFocusRef.current = true;
              focusTargetRef.current = null;
              focusArmedRef.current = false;
            }
            setPage(1);
            setApplied(q);
          }}
        >
          <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-sm text-slate-700">
            Tìm kiếm loại từ điển hoặc tên/mã mục
            <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0A4D73]">
              <PremiumIcon name="search" className="h-5 w-5" />
            </span>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              data-testid="tu-dien-keyword"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-base text-slate-900 shadow-sm transition focus:border-[#0A5C8C] focus:outline-none focus:ring-2 focus:ring-[#0A5C8C]/30"
              placeholder="Ví dụ: XT_YP_TSSX hoặc tên mục…"
            />
            </span>
          </label>
          <button
            type="submit"
            data-testid="tu-dien-search"
            aria-controls="tu-dien-results"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-5 py-2 text-sm font-semibold text-white shadow-md shadow-[#062F49]/20 transition hover:shadow-lg motion-safe:active:translate-y-px"
          >
            <PremiumIcon name="search" className="h-[18px] w-[18px]" />
            Tìm
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="tu-dien-back"
            aria-controls="tu-dien-results"
            onClick={() => {
              pendingFocusRef.current = true;
              focusTargetRef.current = null;
              focusArmedRef.current = false;
              setSelectedType(null);
              setPage(1);
            }}
            className="inline-flex min-h-[48px] items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#062F49] shadow-sm ring-1 ring-[#C7DFEE] transition hover:bg-[#F4F9FC]"
          >
            ← Danh sách loại
          </button>
          <p className="inline-flex min-h-[44px] flex-wrap items-center gap-2 rounded-full bg-[#F4F9FC] px-3 py-1.5 text-sm text-[#04263B] ring-1 ring-[#C7DFEE]">
            Loại: <span className="his-code-chip">{selectedType}</span>
          </p>
        </div>
      )}

      <p className="mt-2 text-xs text-slate-500">
        Nguồn: từ điển hệ thống từ hệ thống gốc · chỉ đọc
        {res ? ` · toàn bộ từ điển ${res.typeCount} loại / ${res.itemCount} mục` : ''}
      </p>

      {/* dot-2694 X-36: nhãn đếm aria-live bền vững 3 trạng thái,
          không bị branch loading/lỗi che (aria-live unmount);
          hậu tố từ khóa chỉ khi đã tải thành công. */}
      <p className="mt-3 text-sm text-slate-700" data-testid="tu-dien-total" aria-live="polite">
        {pagedCountStateLabel({
          loading,
          error: error ?? '',
          total: res?.total ?? null,
          unit:
            selectedType === null
              ? applied && res && !loading && !error
                ? `loại khớp “${applied}”`
                : 'loại'
              : 'mục',
          page,
          totalPages: res ? totalPages : null,
          separator: ' · ',
        })}
      </p>

      {/* dot-3321 premium đợt 5: chỉ số thật toàn bộ từ điển và
          mức đang xem; chưa tải xong hiện dấu gạch. */}
      <PremiumKpiStrip
        ariaLabel="Chỉ số từ điển đang hiển thị"
        items={[
          {
            label: 'Loại từ điển',
            value: res && !loading && !error ? res.typeCount : '—',
            note: 'Toàn bộ loại trong hệ thống gốc',
            icon: 'layers',
          },
          {
            label: 'Mục từ điển',
            value: res && !loading && !error ? res.itemCount : '—',
            note: 'Toàn bộ mục thuộc các loại',
            icon: 'book',
          },
          {
            label: selectedType === null ? 'Loại đang khớp' : 'Mục của loại',
            value: res && !loading && !error ? res.total : '—',
            note:
              selectedType === null
                ? 'Theo từ khóa tìm hiện tại'
                : 'Thuộc loại đang mở',
            icon: 'list',
          },
          {
            label: 'Trang đang xem',
            value: res && !loading && !error ? `${page}/${totalPages}` : '—',
            note: 'Phân trang danh sách bên dưới',
            icon: 'clock',
          },
        ]}
      />

      {/* dot-2724 X-21: board luôn mounted bọc loading/lỗi/
          bảng+nav để aria-controls không treo và có đích trả
          focus; nhãn region đổi theo mức loại/mục. */}
      <div
        id="tu-dien-results"
        ref={resultsRef}
        role="region"
        aria-label={
          selectedType === null
            ? 'Kết quả tra cứu loại từ điển'
            : 'Kết quả danh sách mục từ điển'
        }
        tabIndex={-1}
        data-testid="tu-dien-board"
      >
      {loading ? (
        <div className="mt-4">
          <TableLoadingState data-testid="tu-dien-loading" label="Đang tải từ điển…" />
        </div>
      ) : error ? (
        <p role="alert" className="his-state his-state-error mt-4 flex items-start gap-3 text-sm text-red-800" data-testid="tu-dien-error">
          <PremiumStateIcon variant="error" />
          <span className="min-w-0 break-words pt-2">{error}</span>
        </p>
      ) : (
        <>
          {/* dot-2948 (review166 X-21): mức 1 liệt kê loại, mức 2 mục —
              tên vùng/caption phải đúng mức đang hiện. */}
          <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-md shadow-[#04263B]/5 ring-1 ring-[#E3F0F7]" tabIndex={0} role="region" aria-label={selectedType === null ? 'Bảng danh sách loại từ điển (cuộn ngang)' : 'Bảng danh sách mục từ điển (cuộn ngang)'}>
            <table className="min-w-full bg-white text-left text-sm" data-testid="tu-dien-table">
              <caption className="sr-only">{selectedType === null ? 'Danh sách loại từ điển' : 'Danh sách mục từ điển'}</caption>
              <thead>
                <tr className="bg-gradient-to-r from-[#062F49] via-[#073B5C] to-[#062F49] text-white">
                  {selectedType === null ? (
                    <>
                      <th scope="col" className="whitespace-nowrap px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em]">
                        Loại (mã hệ thống)
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em]">Số mục</th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em]">Mục</th>
                    </>
                  ) : (
                    <>
                      <th scope="col" className="whitespace-nowrap px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em]">Tên mục</th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em]">Mã mục</th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em]">
                        Trạng thái
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {selectedType === null
                  ? ((res?.rows ?? []) as GroupSummary[]).map((row) => (
                      <tr key={row.type} className="border-b border-slate-100 transition last:border-0 odd:bg-white even:bg-[#F4F9FC]/40 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC]">
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-800"><CodeChip label={row.type} /></td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="inline-flex min-h-[32px] items-center rounded-full bg-[#F4F9FC] px-2.5 py-0.5 text-sm font-bold text-[#062F49] ring-1 ring-[#C7DFEE] tabular-nums">{row.itemCount} mục</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <button
                            type="button"
                            data-testid={`tu-dien-open-${row.type.trim()}`}
                            // dot-2939 (review165 X-21): nút dòng trùng tên
                            // "Xem mục" mọi dòng — gắn loại từ điển như
                            // nút dòng Orgs/SystemApps (dot-2655).
                            aria-label={`Xem mục của loại ${row.type.trim()}`}
                            aria-controls="tu-dien-results"
                            onClick={() => {
                              pendingFocusRef.current = true;
                              focusTargetRef.current = null;
                              focusArmedRef.current = false;
                              setSelectedType(row.type);
                              setPage(1);
                            }}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:shadow-md"
                          >
                            Xem mục
                            <span aria-hidden="true">→</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  : ((res?.rows ?? []) as DictItem[]).map((row, i) => (
                      <tr key={i} className="border-b border-slate-100 transition last:border-0 odd:bg-white even:bg-[#F4F9FC]/40 hover:bg-[#F4F9FC] focus-within:bg-[#F4F9FC]">
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-800">{cellText(row.name)}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-800">
                          {cellText(row.code)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-800"><StatusBadge label={cellText(row.zt, 'zt')} /></td>
                      </tr>
                    ))}
                {(res?.rows ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-4">
                      <TableEmptyState
                        data-testid="tu-dien-empty"
                        title={selectedType === null ? 'Không có loại nào khớp.' : 'Loại này không có mục nào.'}
                      />
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <nav aria-label="Phân trang từ điển" className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E3F0F7] bg-gradient-to-r from-[#F4F9FC]/70 via-white to-[#F4F9FC]/50 px-3 py-2.5 shadow-sm">
            <button
              type="button"
              id="tu-dien-prev"
              data-testid="tu-dien-prev"
              // dot-2948: phân biệt với phân trang BaseCrud cùng trang.
              aria-label="Trang trước từ điển"
              disabled={page <= 1}
              aria-controls="tu-dien-results"
              onClick={() => {
                pendingFocusRef.current = true;
                focusTargetRef.current = { id: 'tu-dien-prev', fallbackId: 'tu-dien-next' };
                focusArmedRef.current = false;
                setPage((p) => Math.max(1, p - 1));
              }}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#062F49] shadow-sm ring-1 ring-[#C7DFEE] transition hover:bg-[#F4F9FC] disabled:opacity-50"
            >
              Trang trước
            </button>
            <PaginationSummary page={page} totalPages={totalPages} />
            <button
              type="button"
              id="tu-dien-next"
              data-testid="tu-dien-next"
              aria-label="Trang sau từ điển"
              disabled={page >= totalPages}
              aria-controls="tu-dien-results"
              onClick={() => {
                pendingFocusRef.current = true;
                focusTargetRef.current = { id: 'tu-dien-next', fallbackId: 'tu-dien-prev' };
                focusArmedRef.current = false;
                setPage((p) => Math.min(totalPages, p + 1));
              }}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#062F49] shadow-sm ring-1 ring-[#C7DFEE] transition hover:bg-[#F4F9FC] disabled:opacity-50"
            >
              Trang sau
            </button>
          </nav>
        </>
      )}
      </div>
    </div>
  );
}
