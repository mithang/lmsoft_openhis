'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { formatViDecimalCell } from '@/lib/culture'; // dot-2544
import { normalizeRows } from '@/components/BaseCrudClient';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2644/2648/2687 X-36
import {
  COMBINATION_YIBAO_RESIDUAL,
  catalogFallbackMode,
  combinationRowIsZzfake,
  filterCombinationCatalogFakeRows,
  type CombinationCatalogFakeRow,
} from '@/lib/combination-fake-catalog'; // dot-2780 A021
import {
  COMBINATION_TABS,
  combinationSystemParams,
  combinationYbKeywordFromRow,
  combinationYbParams,
  combinationZfxzLabel,
  type CombinationColumn,
  type CombinationTab,
} from './combination-config';

/**
 * dot-2391 (verify387-combination): trang đối mã BHYT chỉ đọc đúng 4 view
 * gốc Combination (thuốc/vật tư/hạng mục/đối chiếu danh mục). Mỗi tab:
 * lưới hệ thống phân trang + lưới BHYT (tối đa 200 dòng như service gốc
 * top 200), chọn dòng hệ thống tự tra BHYT như btn_selectrow gốc.
 * Không nút đối mã/lưu: ghi đối chiếu BHYT giữ chặn, cần quyết định riêng.
 * dot-2477 (review 60): nhãn zfxz đúng formatter gốc thay số thô;
 * pageSize đúng rowNum từng view (10/20/20/16); lưới BHYT không tự
 * tải top-200 không lọc khi mở tab (gốc gridJSMXList rỗng tới khi
 * chọn dòng/tìm BHYT — tránh hiện BHYT không liên quan + lỗi 502
 * trước thao tác); tìm hệ thống xóa lọc/lưới BHYT như btn_search
 * gốc; chọn dòng xóa cả ô doanh nghiệp (gốc xóa txt_scqy, Next cũ
 * chỉ xóa pzwh nên lọc cũ quay lại ở lần tìm BHYT kế tiếp).
 * dot-2923 (review163 X-21): nút mã dòng/catalog + radio lọc
 * >=44px (r162 live: 13 control <44px, nút h24, radio 24).
 * dot-2934 (review165 slice1 X-21): radio qb/yd/wd thêm p-2.5 —
 * h-11 w-11 trần vẫn đo 24x24 live r164; mẫu h-11 w-11 p-2.5
 * (vai-tro/tu-dien r164 under44=0) mới đủ hộp 44x44, glyph 24px.
 */

type Row = Record<string, unknown>;

const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm rounded-xl bg-slate-50/70 shadow-inner focus:border-[#0A4D73] focus:bg-white focus:ring-2 focus:ring-[#0A5C8C]/40 text-slate-900';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] font-semibold shadow-md ring-1 ring-[#04263B]/20 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50';

async function bffGet(
  action: string,
  params: Record<string, string>,
): Promise<{ data: unknown; notice: string }> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: string;
    notice?: string;
  } | null;
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  // dot-3075: BFF trả rỗng + notice khi bảng vendor BHYT vắng
  // (thay 502) — UI hiện ghi chú, không trình rỗng như dữ liệu thật.
  return {
    data: json.data,
    notice: typeof json.notice === 'string' ? json.notice.trim() : '',
  };
}

function Grid({
  columns,
  rows,
  loading,
  error,
  emptyText,
  onRowClick,
  caption,
  gridId,
  selectedIndex,
  controlsId,
}: {
  columns: CombinationColumn[];
  rows: Row[];
  loading: boolean;
  error: string;
  emptyText: string;
  onRowClick?: (row: Row, index: number, label: string) => void;
  caption: string;
  // dot-2705 (review129 X-21): id đích cho aria-controls của ô/nút
  // tìm kiếm — giữ cả nhánh lỗi để IDREF không treo.
  gridId: string;
  selectedIndex?: number | null;
  controlsId?: string;
}) {
  if (error)
    return (
      <p id={gridId} role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  return (
    <div id={gridId} className="overflow-x-auto rounded-md border border-slate-200 rounded-2xl bg-white shadow-md ring-1 ring-slate-200/70" tabIndex={0} role="region" aria-label={`Bảng ${caption} (cuộn ngang)`}>
      <table className="tc5-table min-w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-slate-50 text-slate-600 bg-gradient-to-r from-[#073B5C] to-[#0A5C8C] text-white [&_th]:py-3 [&_th]:text-xs [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-white">
          <tr>
            {columns.map((c) => (
              <th key={c.name} scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              onClick={
                onRowClick
                  ? () => {
                      const first = columns[0];
                      const label = first
                        ? first.name === 'zfxz'
                          ? combinationZfxzLabel(row[first.name])
                          : (formatViDecimalCell(row[first.name], first.name) ??
                            formatCellValue(row[first.name], first.name))
                        : '';
                      onRowClick(row, i, label);
                    }
                  : undefined
              }
              className={
                selectedIndex === i
                  ? 'border-t border-slate-100 bg-[#F4F9FC]'
                  : onRowClick
                    ? 'cursor-pointer border-t border-slate-100 hover:bg-[#F4F9FC]'
                    : 'border-t border-slate-100'
              }
            >
              {columns.map((c, ci) => {
                const cellText =
                  c.name === 'zfxz'
                    ? combinationZfxzLabel(row[c.name])
                    : (formatViDecimalCell(row[c.name], c.name) ??
                      formatCellValue(row[c.name], c.name));
                return (
                  <td key={c.name} className="whitespace-nowrap px-3 py-2 text-slate-800">
                    {ci === 0 && onRowClick ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRowClick(row, i, cellText);
                        }}
                        aria-pressed={selectedIndex === i}
                        aria-controls={controlsId}
                        aria-label={`Chọn dòng ${cellText} để tra cứu BHYT tương ứng`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center font-medium text-[#073B5C] underline"
                      >
                        {cellText}
                      </button>
                    ) : (
                      cellText
                    )}
                    {/* dot-2780 A021: dòng seed giả ZZFAKE từ API
                        phải gắn nhãn, không trình như dữ liệu thật. */}
                    {ci === 0 && combinationRowIsZzfake(row) && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                        Dữ liệu giả ZZFAKE
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-4 text-center text-slate-500 bg-slate-50/80 font-medium">
                {emptyText}
              </td>
            </tr>
          )}
          {loading && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-4 text-center text-slate-500 bg-slate-50/80 font-medium">
                <span role="status">Đang tải…</span>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/**
 * dot-2780 A021: catalog mẫu ZZFAKE chỉ hiện khi lưới danh mục
 * thật lỗi tải (502 vendor Dzcf/API tắt) để đóng flow so sánh
 * lọc/chọn/xem trạng thái; banner nói thẳng không phải danh mục
 * BHYT thật. Tải lên/Thu hồi YiBao gốc disabled kèm lý do, không
 * gọi dịch vụ ngoài, không ghi DB.
 */
function CatalogFakeFallback({ type, keyword }: { type: string; keyword: string }) {
  const rows = filterCombinationCatalogFakeRows(type, keyword);
  const [selected, setSelected] = useState<CombinationCatalogFakeRow | null>(null);
  return (
    <section
      aria-labelledby="combination-catalog-fake-heading"
      className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3"
    >
      <h3 id="combination-catalog-fake-heading" className="text-base font-semibold text-amber-950">
        Catalog mẫu Dữ liệu giả ZZFAKE — không phải danh mục BHYT thật
      </h3>
      <p role="note" className="text-sm text-amber-950">
        Lưới đối chiếu thật không tải được (vendor/API chưa sẵn sàng) nên hiện mẫu giả
        ZZFAKE để kiểm chứng flow so sánh. Chờ vendor DDL/danh mục BHYT thật cho
        production; không dùng mẫu này để đối mã hay quyết toán. {COMBINATION_YIBAO_RESIDUAL}
      </p>
      <div className="overflow-x-auto rounded-md border border-amber-200 bg-white" tabIndex={0} role="region" aria-label="Bảng catalog mẫu ZZFAKE (cuộn ngang)">
        <table className="tc5-table min-w-full text-left text-sm">
          <caption className="sr-only">Catalog mẫu ZZFAKE đối chiếu danh mục</caption>
          <thead className="bg-amber-100 text-amber-950">
            <tr>
              {['Tên', 'Mã', 'Mã BHYT quốc gia', 'Quy cách thuốc', 'Đã đối chiếu chưa'].map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code} className={selected?.code === row.code ? 'border-t border-amber-100 bg-amber-50' : 'border-t border-amber-100'}>
                <td className="whitespace-nowrap px-3 py-2">
                  <button
                    type="button"
                    aria-pressed={selected?.code === row.code}
                    aria-controls="combination-catalog-fake-detail"
                    aria-label={`Chọn dòng mẫu ${row.name} để xem đối chiếu`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center font-medium text-[#073B5C] underline"
                    onClick={() => setSelected(row)}
                  >
                    {row.name}
                  </button>
                  <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                    Dữ liệu giả ZZFAKE
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2">{row.code}</td>
                <td className="whitespace-nowrap px-3 py-2">{row.gjybdm}</td>
                <td className="whitespace-nowrap px-3 py-2">{row.gg}</td>
                <td className="whitespace-nowrap px-3 py-2">{row.isdz}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-4 text-center text-slate-500 bg-slate-50/80 font-medium">
                  Không có dòng mẫu ZZFAKE khớp loại/từ khóa đã chọn
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div id="combination-catalog-fake-detail" aria-live="polite" className="space-y-2 text-sm text-amber-950">
        {selected ? (
          <p>
            Đang so sánh mẫu: {selected.name} ({selected.code}) ↔ mã BHYT mẫu{' '}
            {selected.gjybdm} — trạng thái: {selected.isdz}. Đây là dữ liệu giả ZZFAKE,
            chưa ghi đối chiếu nào.
          </p>
        ) : (
          <p>Chọn một dòng mẫu để xem đối chiếu.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled aria-describedby="combination-yibao-residual" className={btnGhostCls}>
            Tải lên đối chiếu (chưa mở)
          </button>
          <button type="button" disabled aria-describedby="combination-yibao-residual" className={btnGhostCls}>
            Thu hồi đối chiếu (chưa mở)
          </button>
        </div>
        <p id="combination-yibao-residual">{COMBINATION_YIBAO_RESIDUAL}</p>
      </div>
    </section>
  );
}

function CombinationTabPanel({ tab }: { tab: CombinationTab }) {
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState(tab.defaultType);
  const [sysRows, setSysRows] = useState<Row[]>([]);
  // dot-2644 (X-36): null = chưa biết tổng (đầu/đang tải/lỗi), khác rỗng thật 0.
  const [sysTotal, setSysTotal] = useState<number | null>(null);
  const [sysPage, setSysPage] = useState(1);
  const [sysLoading, setSysLoading] = useState(true);
  const [sysError, setSysError] = useState('');
  // dot-3075: ghi chú bảng vendor vắng (rỗng + notice từ BFF).
  const [sysNotice, setSysNotice] = useState('');
  const [gjybdm, setGjybdm] = useState('');
  const [pzwh, setPzwh] = useState('');
  const [ypmc, setYpmc] = useState('');
  const [dataSource, setDataSource] = useState('1');
  const [ybRows, setYbRows] = useState<Row[]>([]);
  const [ybLoading, setYbLoading] = useState(false);
  const [ybSearched, setYbSearched] = useState(false);
  const [ybError, setYbError] = useState('');
  const [ybNotice, setYbNotice] = useState('');
  const sysSeq = useRef(0);
  const ybSeq = useRef(0);
  // dot-2705 (X-21): dòng hệ thống đã chọn (pressed + announcer tới
  // panel BHYT luôn hiện — không aria-expanded giả disclosure) và
  // trả focus phân trang khi disabled-lúc-tải làm focus rơi BODY.
  const [selectedSysIndex, setSelectedSysIndex] = useState<number | null>(null);
  const [selectedSysLabel, setSelectedSysLabel] = useState('');
  const focusReturnRef = useRef<{ id: string; fallbackId: string } | null>(null);

  useEffect(() => {
    if (sysLoading || !focusReturnRef.current) return;
    const { id, fallbackId } = focusReturnRef.current;
    focusReturnRef.current = null;
    if (document.activeElement === document.body) {
      const target = document.getElementById(id) as HTMLButtonElement | null;
      const fallback = document.getElementById(fallbackId) as HTMLButtonElement | null;
      (target && !target.disabled ? target : fallback && !fallback.disabled ? fallback : null)?.focus();
    }
  }, [sysLoading]);

  const loadSystem = useCallback(
    async (page: number, kw: string, tp: string) => {
      const seq = ++sysSeq.current;
      setSelectedSysIndex(null);
      setSelectedSysLabel('');
      setSysLoading(true);
      setSysError('');
      setSysNotice('');
      setSysTotal(null); // dot-2644: không giữ tổng của lọc/trang trước
      try {
        // dot-2648 (X-36): trang vượt cuối khi dữ liệu thu hẹp ->
        // kẹp về trang cuối thật + tải lại, không "Trang 2/1" giả.
        let wanted = page;
        for (;;) {
          const { data, notice } = await bffGet(
            tab.systemAction,
            combinationSystemParams(tab, { keyword: kw, type: tp, page: wanted, rows: tab.pageSize }),
          );
          if (seq !== sysSeq.current) return;
          const norm = normalizeRows(data);
          const clamped = clampedPagedPage(wanted, Math.ceil(norm.total / tab.pageSize));
          if (clamped < wanted) {
            wanted = clamped;
            continue;
          }
          setSysRows(norm.rows);
          setSysTotal(norm.total);
          setSysNotice(notice);
          setSysPage(wanted);
          break;
        }
      } catch (e) {
        if (seq !== sysSeq.current) return;
        setSysError(friendlyErrorMessage(e, 'Không tải được dữ liệu hệ thống'));
        setSysRows([]);
        setSysNotice('');
        setSysTotal(null); // dot-2644: lỗi tải không phải Tổng 0
      } finally {
        if (seq === sysSeq.current) setSysLoading(false);
      }
    },
    [tab],
  );

  const loadYb = useCallback(
    async (filters: { gjybdm: string; pzwh: string; ypmc: string; dataSource: string }) => {
      if (!tab.ybAction) return;
      const seq = ++ybSeq.current;
      setYbSearched(true);
      setYbLoading(true);
      setYbError('');
      setYbNotice('');
      setYbRows([]); // dot-2657 X-36: xóa kết quả BHYT của lọc cũ
      try {
        const { data, notice } = await bffGet(
          tab.ybAction,
          combinationYbParams(tab, filters),
        );
        if (seq !== ybSeq.current) return;
        setYbRows(normalizeRows(data).rows);
        setYbNotice(notice);
      } catch (e) {
        if (seq !== ybSeq.current) return;
        setYbError(friendlyErrorMessage(e, 'Không tải được dữ liệu BHYT'));
        setYbRows([]);
        setYbNotice('');
      } finally {
        if (seq === ybSeq.current) setYbLoading(false);
      }
    },
    [tab],
  );

  useEffect(() => {
    void loadSystem(1, '', tab.defaultType);
  }, [loadSystem, tab.defaultType]);

  // btn_search gốc: xóa lọc BHYT + lưới BHYT trước khi tải hệ thống
  // (phân trang prev/next không xóa, đúng pager gốc).
  const searchSystem = useCallback(
    (kw: string, tp: string) => {
      if (tab.clearYbOnSystemSearch) {
        setGjybdm('');
        if (tab.clearYbOnSystemSearch === 'all') {
          setPzwh('');
          setYpmc('');
        }
        ybSeq.current += 1;
        setYbRows([]);
        setYbError('');
        setYbNotice('');
        setYbLoading(false);
        setYbSearched(false);
      }
      void loadSystem(1, kw, tp);
    },
    [loadSystem, tab.clearYbOnSystemSearch],
  );

  const totalPages = Math.max(1, Math.ceil((sysTotal ?? 0) / tab.pageSize));
  const ybFilters = tab.ybFilters ?? [];

  // dot-2687 (review126 X-36): nhãn đếm trong aria-live cấp thêm
  // sysLoading/sysError thật của lưới hệ thống
  // (pagedCountStateLabel 3 trạng thái); giữ nguyên lời gọi
  // JSX/khóa aria-live dot-2644.
  const pagedCountLabel = (
    labelTotal: number | null,
    unit: string,
    labelPage: number,
    labelTotalPages: number | null,
    separator?: string,
    pageWord?: string,
  ): string =>
    pagedCountStateLabel({
      loading: sysLoading,
      error: sysError,
      total: labelTotal,
      unit,
      page: labelPage,
      totalPages: labelTotalPages,
      separator,
      pageWord,
    });

  return (
    <div className="space-y-6">
      <section aria-labelledby={`combination-system-heading-${tab.id}`} className="space-y-3">
        <h2 id={`combination-system-heading-${tab.id}`} className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">{tab.systemTitle}</h2>
        {/* dot-2705 (X-21): form search landmark + announcer chọn dòng. */}
        <p className="sr-only" role="status">
          {selectedSysLabel
            ? ybLoading
              ? `Đã chọn dòng ${selectedSysLabel}. Đang tra cứu BHYT tương ứng bên dưới.`
              : ybError
                ? `Đã chọn dòng ${selectedSysLabel}. Không tải được dữ liệu BHYT tương ứng.`
                : ybSearched
                  ? `Đã chọn dòng ${selectedSysLabel}, kết quả BHYT tương ứng hiện bên dưới.`
                  : ''
            : ''}
        </p>
        <form
          role="search"
          aria-label={`Tìm kiếm ${tab.systemTitle}`}
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            searchSystem(keyword, type);
          }}
        >
          <fieldset className="flex flex-wrap items-center gap-3">
            <legend className="sr-only">
              {tab.id === 'danh-muc'
                ? 'Loại danh mục đối chiếu'
                : 'Lọc theo trạng thái đối mã'}
            </legend>
            {tab.typeOptions.map((o) => (
              <label key={o.value} className="flex min-h-[44px] items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  aria-controls={`combination-system-grid-${tab.id}`}
                  className="h-11 w-11 shrink-0 p-2.5 accent-[#0A4D73]"
                  name={`combination-type-${tab.id}`}
                  value={o.value}
                  checked={type === o.value}
                  onChange={() => {
                    setType(o.value);
                    searchSystem(keyword, o.value);
                  }}
                />
                {o.label}
              </label>
            ))}
          </fieldset>
          <div className="min-w-[200px] flex-1">
            <label htmlFor={`combination-keyword-${tab.id}`} className="sr-only">
              {tab.keywordHint}
            </label>
            <input
              id={`combination-keyword-${tab.id}`}
              aria-controls={`combination-system-grid-${tab.id}`}
              className={inputCls}
              value={keyword}
              placeholder={tab.keywordHint}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <button type="submit" aria-controls={`combination-system-grid-${tab.id}`} className={btnCls}>
            Tìm kiếm
          </button>
        </form>
        <Grid
          gridId={`combination-system-grid-${tab.id}`}
          selectedIndex={selectedSysIndex}
          controlsId={tab.ybAction ? `combination-yb-panel-${tab.id}` : undefined}
          columns={tab.systemColumns}
          rows={sysRows}
          loading={sysLoading}
          error={sysError}
          emptyText="Không có dữ liệu"
          caption={tab.systemTitle}
          onRowClick={
            tab.ybAction
              ? (row, index, label) => {
                  setSelectedSysIndex(index);
                  setSelectedSysLabel(label);
                  const kw = combinationYbKeywordFromRow(tab, row);
                  setGjybdm(kw);
                  setPzwh('');
                  setYpmc('');
                  void loadYb({ gjybdm: kw, pzwh: '', ypmc: '', dataSource });
                }
              : undefined
          }
        />
        <nav aria-label={`Phân trang ${tab.systemTitle}`} className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span aria-live="polite" data-testid="combination-system-count">
            {pagedCountLabel(sysTotal, 'bản ghi', sysPage, sysTotal === null ? null : totalPages, ' · ', 'Trang')}
          </span>
          <button
            type="button"
            id={`combination-prev-${tab.id}`}
            aria-controls={`combination-system-grid-${tab.id}`}
            className={btnGhostCls}
            disabled={sysLoading || sysPage <= 1}
            onClick={() => {
              focusReturnRef.current = {
                id: `combination-prev-${tab.id}`,
                fallbackId: `combination-next-${tab.id}`,
              };
              void loadSystem(sysPage - 1, keyword, type);
            }}
          >
            Trang trước
          </button>
          <button
            type="button"
            id={`combination-next-${tab.id}`}
            aria-controls={`combination-system-grid-${tab.id}`}
            className={btnGhostCls}
            disabled={sysLoading || sysPage >= totalPages}
            onClick={() => {
              focusReturnRef.current = {
                id: `combination-next-${tab.id}`,
                fallbackId: `combination-prev-${tab.id}`,
              };
              void loadSystem(sysPage + 1, keyword, type);
            }}
          >
            Trang sau
          </button>
          {tab.ybAction && <span>Chọn một dòng để tra cứu BHYT tương ứng.</span>}
        </nav>
        {/* dot-3075: bảng vendor vắng -> rỗng + ghi chú thân thiện
            thay 502 đỏ; catalog vẫn mở mẫu ZZFAKE gắn nhãn giả. */}
        {sysNotice && !sysLoading && !sysError && (
          <p role="note" className="rounded-md bg-amber-50 px-3 py-2 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900">
            {sysNotice}
          </p>
        )}
        {/* dot-2780 A021: chỉ tab danh-muc + lỗi tải/ghi chú bảng
            vắng mới fallback fake-fallback ZZFAKE; rỗng thật giữ
            thông báo trung thực. */}
        {tab.id === 'danh-muc' &&
          catalogFallbackMode({
            loading: sysLoading,
            error: sysError,
            total: sysTotal,
            notice: sysNotice,
          }) ===
            'fake-fallback' && (
              // dot-2786: remount theo type/keyword để selected mẫu
              // cũ không stale khi lọc đổi (detail của dòng đã bị lọc ra).
              <CatalogFakeFallback
                key={`combination-catalog-fake-${type}-${keyword}`}
                type={type}
                keyword={keyword}
              />
            )}
        {tab.id === 'danh-muc' &&
          catalogFallbackMode({
            loading: sysLoading,
            error: sysError,
            total: sysTotal,
            notice: sysNotice,
          }) ===
            'empty-honest' && (
            <p role="note" className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
              Danh mục thật hiện 0 dòng cho loại/từ khóa này — giữ rỗng trung thực, không
              thay dữ liệu giả. Chờ seed/vendor DDL và danh mục BHYT thật cho production.{' '}
              {COMBINATION_YIBAO_RESIDUAL}
            </p>
          )}
      </section>

      {tab.ybAction && tab.ybColumns && (
        <section
          id={`combination-yb-panel-${tab.id}`}
          aria-labelledby={`combination-yb-heading-${tab.id}`}
          className="space-y-3"
        >
          <h2 id={`combination-yb-heading-${tab.id}`} className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">{tab.ybTitle}</h2>
          <form
            role="search"
            aria-label={`Tìm kiếm ${tab.ybTitle}`}
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              // dot-2705: tìm BHYT thủ công không còn là kết quả
              // của dòng đã chọn — bỏ pressed/announcer cũ.
              setSelectedSysIndex(null);
              setSelectedSysLabel('');
              void loadYb({ gjybdm, pzwh, ypmc, dataSource });
            }}
          >
            <div>
              <label
                htmlFor={`combination-datasource-${tab.id}`}
                className="mb-1 block text-sm text-slate-600"
              >
                Nguồn dữ liệu
              </label>
              <select
                id={`combination-datasource-${tab.id}`}
                aria-controls={`combination-yb-grid-${tab.id}`}
                className={inputCls}
                value={dataSource}
                onChange={(e) => setDataSource(e.target.value)}
              >
                <option value="1">Chế độ xem hệ thống</option>
                <option value="2">Thư mục tải BHYT</option>
              </select>
            </div>
            {ybFilters.includes('gjybdm') && (
              <div className="min-w-[200px] flex-1">
                <label htmlFor={`combination-gjybdm-${tab.id}`} className="sr-only">
                  {tab.gjybdmHint}
                </label>
                <input
                  id={`combination-gjybdm-${tab.id}`}
                  aria-controls={`combination-yb-grid-${tab.id}`}
                  className={inputCls}
                  value={gjybdm}
                  placeholder={tab.gjybdmHint}
                  onChange={(e) => setGjybdm(e.target.value)}
                />
              </div>
            )}
            {ybFilters.includes('pzwh') && (
              <div className="min-w-[180px] flex-1">
                <label htmlFor={`combination-pzwh-${tab.id}`} className="sr-only">
                  {tab.pzwhLabel}
                </label>
                <input
                  id={`combination-pzwh-${tab.id}`}
                  aria-controls={`combination-yb-grid-${tab.id}`}
                  className={inputCls}
                  value={pzwh}
                  placeholder={tab.pzwhLabel}
                  onChange={(e) => setPzwh(e.target.value)}
                />
              </div>
            )}
            {ybFilters.includes('ypmc') && (
              <div className="min-w-[200px] flex-1">
                <label htmlFor={`combination-ypmc-${tab.id}`} className="sr-only">
                  {tab.ypmcLabel}
                </label>
                <input
                  id={`combination-ypmc-${tab.id}`}
                  aria-controls={`combination-yb-grid-${tab.id}`}
                  className={inputCls}
                  value={ypmc}
                  placeholder={tab.ypmcLabel}
                  onChange={(e) => setYpmc(e.target.value)}
                />
              </div>
            )}
            <button
              type="submit"
              aria-controls={`combination-yb-grid-${tab.id}`}
              className={btnCls}
            >
              Tìm kiếm
            </button>
          </form>
          <Grid
            gridId={`combination-yb-grid-${tab.id}`}
            columns={tab.ybColumns}
            rows={ybRows}
            loading={ybLoading}
            error={ybError}
            emptyText={
              ybSearched
                ? 'Không có dữ liệu BHYT'
                : 'Chọn một dòng hệ thống hoặc bấm Tìm kiếm để tra cứu BHYT'
            }
            caption={tab.ybTitle ?? tab.systemTitle}
          />
          {ybNotice && !ybLoading && !ybError && (
            <p role="note" className="rounded-md bg-amber-50 px-3 py-2 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900">
              {ybNotice}
            </p>
          )}
          <p
            className="text-sm text-slate-600"
            data-testid="combination-yb-count"
            aria-live="polite"
          >
            {/* dot-2870 (review155 X-36): nhãn đếm BHYT bền vững
                (mẫu dot-2830) — idle/loading/lỗi chưa xác định
                thay vì im lặng (dot-2657 chỉ hiện khi tra xong),
                rỗng thật Tổng 0; trần 200 như hệ thống gốc. */}
            {pagedCountStateLabel({
              loading: ybLoading,
              error: ybError,
              total: ybSearched && !ybLoading && !ybError ? ybRows.length : null,
              unit: 'dòng BHYT',
              page: 1,
              totalPages: null,
              showPage: false,
            })}{' '}
            (tối đa 200 dòng như hệ thống gốc). Chỉ đọc để đối chiếu — lưu đối mã BHYT chưa mở ở cổng mới.
          </p>
        </section>
      )}

      {tab.note && <p className="text-sm text-slate-600">{tab.note}</p>}
    </div>
  );
}

export function CombinationClient() {
  const [activeId, setActiveId] = useState(COMBINATION_TABS[0].id);
  const active = COMBINATION_TABS.find((t) => t.id === activeId) ?? COMBINATION_TABS[0];
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Đối chiếu mã thuốc, vật tư và hạng mục với danh mục BHYT quốc gia. Dữ liệu thật qua
        API gốc, chỉ đọc.
      </p>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Loại đối mã" onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          const tabs = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
          );
          const idx = tabs.indexOf(document.activeElement as HTMLButtonElement);
          if (idx < 0 || tabs.length === 0) return;
          e.preventDefault();
          const next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          tabs[next]?.focus();
          tabs[next]?.click();
        }}>
        {COMBINATION_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`combination-tab-${t.id}`}
            aria-controls="combination-panel"
            aria-selected={t.id === active.id}
            tabIndex={t.id === active.id ? 0 : -1}
            className={
              t.id === active.id
                ? btnCls
                : 'inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'
            }
            onClick={() => setActiveId(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="combination-panel" role="tabpanel" aria-labelledby={`combination-tab-${active.id}`}>
        <CombinationTabPanel key={active.id} tab={active} />
      </div>
    </div>
  );
}
