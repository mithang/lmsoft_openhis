'use client';

import { useEffect, useRef, useState } from 'react';
import {
  GZYB_CATALOGUES,
  catalogueColumns,
  isGzybCatalogueCode,
  parseCataloguePage,
  parseGzybMaxLsh,
  parseGzybVer,
} from './gzyb-catalogue';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2644/2648/2687 X-36

/**
 * Cơ sở dữ liệu BHYT (GzybBaseInfo, dot-2393 A071-A074) — đọc thật
 * qua BFF /api/base ← HOSP.API BaseController (bọc controller gốc):
 * - A074 MedicalInsuranceCatalogue tab tải danh mục: chọn danh mục
 *   (#XZNR) → A072 GetVer hiện Số phiên bản (#BBH, reset 0 + xóa
 *   #mlmc như gốc) và lưới CatalogueData(tbname, key) 15 dòng/trang
 *   (rowNum gốc), Tìm kiếm theo Thuốc/Tên hạng mục.
 * - A073 Index: nút lấy A071 GetGzybItemCode_MaxLsh (số thứ tự lớn
 *   nhất hạng mục BHYT, gốc lấy trước khi tải danh mục hạng mục).
 * Không nút giả: tải danh mục/ICD10/đối chiếu mã gốc cần dịch vụ
 * BHYT cục bộ + ghi đối chiếu mã — chưa mở ở cổng mới, ghi rõ dưới
 * trang thay vì hiện nút bấm không chạy.
 */

const PAGE_SIZE = 15; // rowNum jqGrid gốc MedicalInsuranceCatalogue

type Row = Record<string, unknown>;

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: string;
  } | null;
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  return json.data;
}

function cellText(v: unknown): string {
  if (v == null) return '—';
  if (typeof v === 'string') return v.trim() ? v : '—';
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

// dot-3305 premium thanh toán: ô nhập/nút/bảng nâng cấp trình bày
// (bo góc lớn, vòng focus rõ, nút gradient, đầu bảng đậm) — giữ
// nguyên id, handler, form-binding và dữ liệu thật bên dưới.
const inputCls =
  'min-h-[48px] w-full min-w-0 rounded-2xl border border-slate-300 bg-white/95 px-3.5 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] py-2.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 hover:border-teal-400 focus:border-teal-600 focus:outline-none focus:ring-4 focus:ring-teal-600/15 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/15';
const btnCls =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-teal-800 to-cyan-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-teal-900/25 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-semibold text-teal-800 shadow-sm transition hover:border-teal-400 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-50';

export function GzybCatalogueClient() {
  const [tbname, setTbname] = useState('0');
  const [bbh, setBbh] = useState('0');
  const [mlmc, setMlmc] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  // dot-2644 (X-36): null = chưa chọn/chưa biết tổng/lỗi, khác rỗng thật 0.
  const [records, setRecords] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // dot-2620 (review107 X-21): lỗi chưa chọn danh mục gắn vào select
  // (aria-invalid/describedby + inline + focus), banner giữ nguyên.
  const [catalogueError, setCatalogueError] = useState(false);
  const [verError, setVerError] = useState('');
  const [maxLsh, setMaxLsh] = useState<number | null>(null);
  const [maxLshLoading, setMaxLshLoading] = useState(false);
  const [maxLshError, setMaxLshError] = useState('');
  // Chống race: đổi danh mục/tìm/chuyển trang nhanh, chỉ yêu cầu
  // mới nhất được ghi state (gốc async GetVer + jqGrid reload).
  const seqRef = useRef(0);
  // dot-2705 (review129 X-21): nút tìm/phân trang/số thứ tự
  // disabled lúc tải làm focus rơi về BODY — trả focus về nút đã
  // bấm khi tải xong, chỉ khi focus vẫn ở BODY (không cướp focus
  // đã chuyển đi), fallback nút kề khi đích disabled trang biên.
  const focusReturnRef = useRef<{ id: string; fallbackId: string } | null>(null);

  useEffect(() => {
    if (loading || maxLshLoading || !focusReturnRef.current) return;
    const { id, fallbackId } = focusReturnRef.current;
    focusReturnRef.current = null;
    if (document.activeElement === document.body) {
      const target = document.getElementById(id) as HTMLButtonElement | null;
      const fallback = document.getElementById(fallbackId) as HTMLButtonElement | null;
      (target && !target.disabled ? target : fallback && !fallback.disabled ? fallback : null)?.focus();
    }
  }, [loading, maxLshLoading]);

  async function loadGrid(code: string, key: string, p: number, seq: number) {
    // dot-2648 (X-36): trang vượt cuối (dữ liệu thu hẹp) kẹp về
    // trang cuối thật + tải lại, không hiện "trang 2/1" rỗng giả.
    let wanted = p;
    for (;;) {
      const data = await bffGet('GzybBaseInfo_CatalogueData', {
        tbname: code,
        key,
        page: String(wanted),
        rows: String(PAGE_SIZE),
      });
      if (seq !== seqRef.current) return;
      const parsed = parseCataloguePage(data);
      const clamped = clampedPagedPage(wanted, Math.ceil(parsed.records / PAGE_SIZE));
      if (clamped < wanted) {
        wanted = clamped;
        continue;
      }
      setRows(parsed.rows);
      setRecords(parsed.records);
      setPage(wanted);
      return;
    }
  }

  function failCatalogue(message: string) {
    setError(message);
    setCatalogueError(true);
    requestAnimationFrame(() => document.getElementById('gzyb-catalogue')?.focus());
  }

  async function onCatalogueChange(code: string) {
    setTbname(code);
    const seq = ++seqRef.current;
    setError('');
    setCatalogueError(false);
    setVerError('');
    setRows([]);
    setRecords(null); // dot-2644: chưa biết/lỗi không phải Tổng 0
    setPage(1);
    if (!isGzybCatalogueCode(code)) {
      setBbh('0');
      return;
    }
    // Gốc: đổi danh mục → BBH=0, mlmc rỗng, GetVer() + gridList().
    setBbh('0');
    setMlmc('');
    setLoading(true);
    try {
      const [verResult, gridResult] = await Promise.allSettled([
        bffGet('GzybBaseInfo_GetVer', { tbname: code }),
        loadGrid(code, '', 1, seq),
      ]);
      if (seq !== seqRef.current) return;
      if (verResult.status === 'fulfilled') {
        try {
          setBbh(parseGzybVer(verResult.value));
        } catch (e) {
          setVerError(e instanceof Error ? e.message : 'Lấy số phiên bản danh mục sai');
        }
      } else {
        setVerError(
          verResult.reason instanceof Error
            ? verResult.reason.message
            : 'Lấy số phiên bản danh mục sai',
        );
      }
      if (gridResult.status === 'rejected' && seq === seqRef.current) {
        setError(
          gridResult.reason instanceof Error
            ? gridResult.reason.message
            : 'Không tải được dữ liệu',
        );
        setRows([]);
        setRecords(null); // dot-2644: chưa biết/lỗi không phải Tổng 0
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onSearch() {
    if (!isGzybCatalogueCode(tbname)) {
      focusReturnRef.current = null; // dot-2705: lỗi validation tự focus select
      failCatalogue('Vui lòng chọn danh mục');
      return;
    }
    const seq = ++seqRef.current;
    setLoading(true);
    setError('');
    setCatalogueError(false);
    setRecords(null); // dot-2648: không giữ tổng của lọc trước khi đang tải
    try {
      await loadGrid(tbname, mlmc.trim(), 1, seq);
    } catch (e) {
      if (seq !== seqRef.current) return;
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu');
      setRows([]);
      setRecords(null); // dot-2644: chưa biết/lỗi không phải Tổng 0
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onPage(p: number) {
    if (!isGzybCatalogueCode(tbname) || p < 1) return;
    const seq = ++seqRef.current;
    setLoading(true);
    setError('');
    setRecords(null); // dot-2648: không giữ tổng của trang trước khi đang tải
    try {
      await loadGrid(tbname, mlmc.trim(), p, seq);
    } catch (e) {
      if (seq !== seqRef.current) return;
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu');
      setRows([]);
      setRecords(null); // dot-2644: lỗi chuyển trang không giữ tổng cũ
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function onMaxLsh() {
    setMaxLshLoading(true);
    setMaxLshError('');
    try {
      const data = await bffGet('GzybBaseInfo_GetGzybItemCode_MaxLsh', {});
      const v = parseGzybMaxLsh(data);
      if (v === null) {
        // Gốc: lsh rỗng → cảnh báo thất bại, không đi tiếp.
        setMaxLsh(null);
        setMaxLshError('Lấy số thứ tự lớn nhất của hạng mục dịch vụ thất bại');
      } else {
        setMaxLsh(v);
      }
    } catch (e) {
      setMaxLsh(null);
      setMaxLshError(
        e instanceof Error ? e.message : 'Lấy số thứ tự lớn nhất của hạng mục dịch vụ thất bại',
      );
    } finally {
      setMaxLshLoading(false);
    }
  }

  const columns = isGzybCatalogueCode(tbname) ? catalogueColumns(tbname) : [];
  const totalPages = Math.max(1, Math.ceil((records ?? 0) / PAGE_SIZE));

  // dot-2687 (review126 X-36): nhãn đếm trong aria-live cấp thêm
  // loading/error thật của lưới (pagedCountStateLabel 3 trạng
  // thái); giữ nguyên lời gọi JSX/khóa aria-live dot-2644.
  const pagedCountLabel = (
    labelTotal: number | null,
    unit: string,
    labelPage: number,
    labelTotalPages: number | null,
  ): string =>
    pagedCountStateLabel({
      loading,
      error,
      total: labelTotal,
      unit,
      page: labelPage,
      totalPages: labelTotalPages,
    });

  return (
    <div className="space-y-5">
      <section aria-labelledby="gzyb-catalogue-heading" className="his-surface relative overflow-hidden rounded-3xl border-teal-100 sm:rounded-[28px] bg-gradient-to-br from-white via-white to-teal-50/70 p-5 shadow-[0_28px_60px_-28px_rgba(4,47,46,0.55)] ring-1 ring-teal-900/5 sm:p-6">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-800 via-violet-600 to-cyan-500" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border-[16px] border-indigo-100/60" />
        <h2 id="gzyb-catalogue-heading" className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-indigo-800 to-violet-700 text-white shadow-lg shadow-teal-900/25 ring-1 ring-white/40"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3Z" /><path d="M3 6v12c0 1.66 4.03 3 9 3s9-1.34 9-3V6" /><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3" /></svg></span>Danh mục BHYT</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chọn danh mục để xem số phiên bản hiện có và dữ liệu danh mục đã tải trong hệ thống.
        </p>
        {/* dot-3305: thẻ KPI từ dữ liệu thật đang nạp (tổng bản ghi,
            số phiên bản, danh mục đang chọn, số thứ tự lớn nhất);
            chưa biết thì hiện dấu gạch, không bịa số. */}
        <ul data-testid="gzyb-kpi" className="mt-4 grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4" aria-label="Chỉ số danh mục BHYT đang nạp">
          {[
            { value: records === null ? '—' : String(records), label: 'Tổng bản ghi của danh mục đang chọn', card: 'from-teal-800 via-teal-700 to-cyan-700 shadow-teal-900/40' },
            { value: bbh, label: 'Số phiên bản danh mục hiện có', card: 'from-cyan-800 via-sky-700 to-blue-700 shadow-sky-900/40' },
            { value: isGzybCatalogueCode(tbname) ? (GZYB_CATALOGUES.find((c) => c.code === tbname)?.label ?? '—') : 'Chưa chọn', label: 'Danh mục BHYT đang tra cứu', card: 'from-indigo-800 via-indigo-700 to-violet-700 shadow-indigo-900/40' },
            { value: maxLsh === null ? 'Chưa lấy' : String(maxLsh), label: 'Số thứ tự lớn nhất của hạng mục BHYT', card: 'from-violet-800 via-purple-700 to-fuchsia-700 shadow-purple-900/40' },
          ].map((k, ki) => (
            <li key={k.label} className={`his-kpi group relative min-w-0 overflow-hidden rounded-[20px] border-0 bg-gradient-to-br p-4 pt-6 text-right text-white shadow-[0_20px_40px_-16px] ring-1 ring-white/25 transition duration-300 hover:-translate-y-1 ${k.card}`}>
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-9 h-24 w-24 rounded-full border-[12px] border-white/10" />
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/15" />
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-white/70 via-white/25 to-transparent" />
            <span aria-hidden="true" className="absolute left-3 top-3 inline-flex h-6 min-w-[30px] items-center justify-center rounded-full bg-white/15 px-1.5 text-[11px] font-extrabold tracking-wider text-white/90 ring-1 ring-inset ring-white/30 tabular-nums">{String(ki + 1).padStart(2, '0')}</span>
              <p className="relative break-words pl-10 text-right text-[22px] font-extrabold leading-snug tracking-tight tabular-nums">{k.value}</p>
              <p className="relative mt-1.5 border-t border-white/20 pt-1.5 text-right text-[13px] leading-snug text-white/90">{k.label}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-3 rounded-[22px] border border-indigo-100 bg-white/70 p-4 shadow-[inset_0_1px_0_#fff,0_18px_38px_-26px_rgba(30,27,75,0.5)] backdrop-blur sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <label className="block text-sm font-semibold text-slate-800" htmlFor="gzyb-catalogue">
            Danh mục:
            <select
              id="gzyb-catalogue"
              aria-controls={isGzybCatalogueCode(tbname) ? 'gzyb-catalogue-panel' : undefined}
              className={inputCls}
              value={tbname}
              required
              aria-required="true"
              aria-invalid={catalogueError}
              aria-describedby={catalogueError ? 'gzyb-catalogue-error' : undefined}
              onChange={(e) => void onCatalogueChange(e.target.value)}
            >
              <option value="0">============Vui lòng chọn============</option>
              {GZYB_CATALOGUES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            {catalogueError ? (
              <span id="gzyb-catalogue-error" className="mt-1 block text-sm text-red-700">
                Vui lòng chọn danh mục
              </span>
            ) : null}
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Số phiên bản:
            <input className={`${inputCls} text-right font-bold tabular-nums`} value={bbh} readOnly />
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Thuốc/Tên hạng mục:
            <input
              aria-controls={isGzybCatalogueCode(tbname) ? 'gzyb-catalogue-panel' : undefined}
              className={inputCls}
              value={mlmc}
              onChange={(e) => setMlmc(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void onSearch();
              }}
            />
          </label>
          <button
            type="button"
            id="gzyb-search-button"
            aria-controls={isGzybCatalogueCode(tbname) ? 'gzyb-catalogue-panel' : undefined}
            className={btnCls}
            disabled={loading}
            onClick={() => {
              focusReturnRef.current = { id: 'gzyb-search-button', fallbackId: 'gzyb-catalogue' };
              void onSearch();
            }}
          >
            Tìm kiếm
          </button>
        </div>
        {verError ? (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-gradient-to-r from-red-50 to-white px-4 py-3 text-sm font-medium text-red-800 shadow-[0_14px_30px_-18px_rgba(185,28,28,0.55)]">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>
            <span>Lấy số phiên bản danh mục sai: {verError}</span>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-gradient-to-r from-red-50 to-white px-4 py-3 text-sm font-medium text-red-800 shadow-[0_14px_30px_-18px_rgba(185,28,28,0.55)]">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>
            <span>{error}</span>
          </p>
        ) : null}
        {/* dot-2705 (X-21): announcer thường trực — nav đếm bên
            dưới mount theo danh mục nên live region của nó có thể
            bị bỏ lỡ; dòng Đang tải hiện hữu không live trùng. */}
        <p className="sr-only" role="status">
          {loading
            ? 'Đang tải dữ liệu danh mục BHYT…'
            : records !== null && !error && isGzybCatalogueCode(tbname)
              ? `Đã nạp ${records} bản ghi danh mục ${GZYB_CATALOGUES.find((c) => c.code === tbname)?.label ?? 'BHYT'}.`
              : ''}
        </p>
        {loading ? <p className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-teal-50 to-cyan-50 px-4 py-2 text-sm font-semibold text-teal-900 shadow-sm ring-1 ring-inset ring-teal-200"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0 animate-spin text-teal-700" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.2-8.56" /></svg>Đang tải dữ liệu…</p> : null}
        {!isGzybCatalogueCode(tbname) ? (
          <div className="mt-4 rounded-[24px] border-2 border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-cyan-50/60 px-4 py-10 text-center shadow-inner"><p className="text-sm font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-3 h-12 w-12 rounded-full bg-white p-3 text-slate-500 shadow-md ring-1 ring-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>Vui lòng chọn danh mục để xem dữ liệu.</p></div>
        ) : (
          <section
            id="gzyb-catalogue-panel"
            aria-label={`Dữ liệu ${GZYB_CATALOGUES.find((c) => c.code === tbname)?.label ?? 'danh mục BHYT'}`}
          >
            <div className="mt-4 max-h-[72vh] overflow-auto rounded-[20px] border border-indigo-200/80 shadow-[0_22px_48px_-28px_rgba(30,27,75,0.55)] ring-1 ring-indigo-900/5" tabIndex={0} role="region" aria-label={`Bảng ${GZYB_CATALOGUES.find((c) => c.code === tbname)?.label ?? 'danh mục cơ sở BHYT'} (cuộn ngang)`}>
              <table className="min-w-[680px] w-full border-collapse text-sm">
                <caption className="sr-only">
                  {GZYB_CATALOGUES.find((c) => c.code === tbname)?.label ??
                    'Danh mục BHYT'}
                </caption>
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th scope="col"
                        key={c.name}
                        className={`sticky top-0 z-10 bg-gradient-to-r from-indigo-950 via-indigo-900 to-cyan-800 px-3 py-3.5 text-[13px] font-bold uppercase tracking-wider text-white shadow-[inset_0_-2px_0_rgba(103,232,249,0.55)] ${/(_CNT|_PRC|_AMT|_QTY|_PRICE|_AMOUNT|_FEE|_RATE|_MONEY|_JE|_DJ|_BL)$/.test(c.name) || c.name === 'VER' ? 'text-right' : 'text-left'}`}
                      >
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="odd:bg-white even:bg-indigo-50/50 transition hover:bg-cyan-50 hover:shadow-[inset_4px_0_0_#4f46e5]">
                      {columns.map((c) => (
                        <td key={c.name} className={`border-b border-slate-100 px-3 py-2.5 text-slate-800 ${/(_CNT|_PRC|_AMT|_QTY|_PRICE|_AMOUNT|_FEE|_RATE|_MONEY|_JE|_DJ|_BL)$/.test(c.name) || c.name === 'VER' ? 'text-right font-semibold tabular-nums' : ''}`}>
                          {c.name.includes('FLAG') && cellText(r[c.name]) !== '—' ? (
                            <span className={`inline-flex min-w-[52px] items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold shadow-sm ring-1 ring-inset ${['1', 'Có', 'true'].includes(cellText(r[c.name])) ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
                              {cellText(r[c.name])}
                            </span>
                          ) : (
                            cellText(r[c.name])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {!loading && rows.length === 0 ? (
                    <tr>
                      <td colSpan={columns.length} className="bg-slate-50/70 px-4 py-10 text-center font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="mx-auto mb-3 h-12 w-12 rounded-full bg-white p-3 text-slate-500 shadow-md ring-1 ring-slate-200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1zM10 12h4" /></svg>
                        {error ? 'Không tải được dữ liệu danh mục — chưa xác định được danh mục có rỗng hay không.' : 'Không có dữ liệu danh mục.'}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <nav aria-label="Phân trang danh mục BHYT" className="mt-3 flex flex-wrap items-center gap-2 rounded-[20px] border border-indigo-100 bg-white/75 p-2.5 text-sm text-slate-700 shadow-sm backdrop-blur">
              {/* dot-2895 (review159 X-36): testid riêng nhãn Tổng. */}
              <span aria-live="polite" data-testid="gzyb-count" className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-indigo-800 via-violet-700 to-cyan-700 px-4 py-1.5 font-bold text-white shadow-lg shadow-indigo-900/25 ring-1 ring-inset ring-white/30 tabular-nums">
                {pagedCountLabel(records, 'bản ghi', page, records === null ? null : totalPages)}
              </span>
              <button
                type="button"
                id="gzyb-prev"
                aria-controls="gzyb-catalogue-panel"
                className={btnGhostCls}
                disabled={loading || page <= 1}
                onClick={() => {
                  focusReturnRef.current = { id: 'gzyb-prev', fallbackId: 'gzyb-next' };
                  void onPage(page - 1);
                }}
              >
                Trang trước
              </button>
              <button
                type="button"
                id="gzyb-next"
                aria-controls="gzyb-catalogue-panel"
                className={btnGhostCls}
                disabled={loading || page >= totalPages}
                onClick={() => {
                  focusReturnRef.current = { id: 'gzyb-next', fallbackId: 'gzyb-prev' };
                  void onPage(page + 1);
                }}
              >
                Trang sau
              </button>
            </nav>
            {/* dot-3314: thanh tiến trình trang từ page/totalPages thật. */}
            <div aria-hidden="true" className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 shadow-inner ring-1 ring-inset ring-slate-200">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 transition-all duration-500" style={{ width: `${Math.min(100, Math.max(4, (page / totalPages) * 100))}%` }} />
            </div>
          </section>
        )}
      </section>

      <section aria-labelledby="gzyb-basic-heading" className="his-surface relative overflow-hidden rounded-3xl border-indigo-100 sm:rounded-[28px] bg-gradient-to-br from-white via-white to-indigo-50/70 p-5 shadow-[0_28px_60px_-28px_rgba(30,27,75,0.55)] ring-1 ring-indigo-900/5 sm:p-6">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-violet-800 via-fuchsia-600 to-indigo-500" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border-[16px] border-violet-100/60" />
        <h2 id="gzyb-basic-heading" className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-slate-900"><span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-violet-800 to-fuchsia-700 text-white shadow-lg shadow-teal-900/25 ring-1 ring-white/40"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg></span>Thông tin cơ bản BHYT</h2>
        <p className="mt-1 text-sm text-slate-600">
          Số thứ tự lớn nhất của hạng mục BHYT trong hệ thống (lấy trước khi tải danh mục hạng mục
          dịch vụ như thao tác gốc).
        </p>
        {/* dot-2705 (X-21): nút mở panel kết quả theo APG
            disclosure — aria-expanded boolean thật (bài học
            dot-2692), aria-controls chỉ khi kết quả đang mounted;
            announcer thường trực báo kết quả. */}
        <p className="sr-only" role="status">
          {maxLshLoading
            ? 'Đang lấy số thứ tự lớn nhất của hạng mục BHYT…'
            : maxLsh !== null
              ? `Số thứ tự lớn nhất là ${maxLsh}.`
              : ''}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            id="gzyb-maxlsh-button"
            aria-expanded={maxLsh !== null}
            aria-controls={maxLsh !== null ? 'gzyb-maxlsh-result' : undefined}
            className={btnCls}
            disabled={maxLshLoading}
            onClick={() => {
              focusReturnRef.current = { id: 'gzyb-maxlsh-button', fallbackId: 'gzyb-search-button' };
              void onMaxLsh();
            }}
          >
            Lấy số thứ tự lớn nhất
          </button>
          {maxLsh !== null ? (
            <span id="gzyb-maxlsh-result" className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-800 to-violet-700 px-5 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-900/25 ring-1 ring-white/30 tabular-nums">
              Số thứ tự lớn nhất: <strong className="text-lg font-extrabold tabular-nums">{maxLsh}</strong>
            </span>
          ) : null}
        </div>
        {maxLshError ? (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-2xl border border-red-200 border-l-4 border-l-red-500 bg-gradient-to-r from-red-50 to-white px-4 py-3 text-sm font-medium text-red-800 shadow-[0_14px_30px_-18px_rgba(185,28,28,0.55)]">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></svg>
            <span>{maxLshError}</span>
          </p>
        ) : null}
      </section>

      <p className="flex items-start gap-3 rounded-[24px] border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-br from-amber-50 via-white to-orange-50 px-5 py-4 text-sm leading-relaxed text-amber-900 shadow-[0_18px_40px_-24px_rgba(180,83,9,0.55)]"><svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg><span>
        Chưa mở ở cổng mới: tải danh mục BHYT/ICD10 và tải đối chiếu mã (cần dịch vụ BHYT cục bộ
        trên máy trạm; lưu đối chiếu mã là ghi đối chiếu BHYT, giữ chặn chờ quyết định riêng).
        Trang này chỉ đọc danh mục và số phiên bản thật trong hệ thống.</span>
      </p>
    </div>
  );
}
