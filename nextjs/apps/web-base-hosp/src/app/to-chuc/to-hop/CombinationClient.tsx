'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { formatViDecimalCell } from '@/lib/culture'; // dot-2544
import { normalizeRows } from '@/components/BaseCrudClient';
import { clampedPagedPage, pagedCountStateLabel } from '@/lib/pagination'; // dot-2644/2648/2687 X-36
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
 */

type Row = Record<string, unknown>;

const inputCls =
  'min-h-[40px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900';
const btnCls =
  'inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[36px] items-center rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50';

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

function Grid({
  columns,
  rows,
  loading,
  error,
  emptyText,
  onRowClick,
  caption,
}: {
  columns: CombinationColumn[];
  rows: Row[];
  loading: boolean;
  error: string;
  emptyText: string;
  onRowClick?: (row: Row) => void;
  caption: string;
}) {
  if (error)
    return (
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  return (
    <div className="overflow-x-auto rounded-md border border-slate-200" tabIndex={0} role="region" aria-label={`Bảng ${caption} (cuộn ngang)`}>
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-slate-50 text-slate-600">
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
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={
                onRowClick
                  ? 'cursor-pointer border-t border-slate-100 hover:bg-teal-50'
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
                          onRowClick(row);
                        }}
                        aria-label={`Chọn dòng ${cellText} để tra cứu BHYT tương ứng`}
                        className="inline-flex min-h-[24px] items-center font-medium text-teal-800 underline"
                      >
                        {cellText}
                      </button>
                    ) : (
                      cellText
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-4 text-center text-slate-500">
                {emptyText}
              </td>
            </tr>
          )}
          {loading && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-4 text-center text-slate-500">
                <span role="status">Đang tải…</span>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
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
  const [gjybdm, setGjybdm] = useState('');
  const [pzwh, setPzwh] = useState('');
  const [ypmc, setYpmc] = useState('');
  const [dataSource, setDataSource] = useState('1');
  const [ybRows, setYbRows] = useState<Row[]>([]);
  const [ybLoading, setYbLoading] = useState(false);
  const [ybSearched, setYbSearched] = useState(false);
  const [ybError, setYbError] = useState('');
  const sysSeq = useRef(0);
  const ybSeq = useRef(0);

  const loadSystem = useCallback(
    async (page: number, kw: string, tp: string) => {
      const seq = ++sysSeq.current;
      setSysLoading(true);
      setSysError('');
      setSysTotal(null); // dot-2644: không giữ tổng của lọc/trang trước
      try {
        // dot-2648 (X-36): trang vượt cuối khi dữ liệu thu hẹp ->
        // kẹp về trang cuối thật + tải lại, không "Trang 2/1" giả.
        let wanted = page;
        for (;;) {
          const data = await bffGet(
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
          setSysPage(wanted);
          break;
        }
      } catch (e) {
        if (seq !== sysSeq.current) return;
        setSysError(friendlyErrorMessage(e, 'Không tải được dữ liệu hệ thống'));
        setSysRows([]);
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
      setYbRows([]); // dot-2657 X-36: xóa kết quả BHYT của lọc cũ
      try {
        const data = await bffGet(tab.ybAction, combinationYbParams(tab, filters));
        if (seq !== ybSeq.current) return;
        setYbRows(normalizeRows(data).rows);
      } catch (e) {
        if (seq !== ybSeq.current) return;
        setYbError(friendlyErrorMessage(e, 'Không tải được dữ liệu BHYT'));
        setYbRows([]);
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
      <section aria-label={tab.systemTitle} className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{tab.systemTitle}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <fieldset className="flex flex-wrap items-center gap-3">
            <legend className="sr-only">
              {tab.id === 'danh-muc'
                ? 'Loại danh mục đối chiếu'
                : 'Lọc theo trạng thái đối mã'}
            </legend>
            {tab.typeOptions.map((o) => (
              <label key={o.value} className="flex min-h-[40px] items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  className="h-6 w-6 shrink-0"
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
              className={inputCls}
              value={keyword}
              placeholder={tab.keywordHint}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') searchSystem(keyword, type);
              }}
            />
          </div>
          <button type="button" className={btnCls} onClick={() => searchSystem(keyword, type)}>
            Tìm kiếm
          </button>
        </div>
        <Grid
          columns={tab.systemColumns}
          rows={sysRows}
          loading={sysLoading}
          error={sysError}
          emptyText="Không có dữ liệu"
          caption={tab.systemTitle}
          onRowClick={
            tab.ybAction
              ? (row) => {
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
          <span aria-live="polite">
            {pagedCountLabel(sysTotal, 'bản ghi', sysPage, sysTotal === null ? null : totalPages, ' · ', 'Trang')}
          </span>
          <button
            type="button"
            className={btnGhostCls}
            disabled={sysLoading || sysPage <= 1}
            onClick={() => void loadSystem(sysPage - 1, keyword, type)}
          >
            Trang trước
          </button>
          <button
            type="button"
            className={btnGhostCls}
            disabled={sysLoading || sysPage >= totalPages}
            onClick={() => void loadSystem(sysPage + 1, keyword, type)}
          >
            Trang sau
          </button>
          {tab.ybAction && <span>Chọn một dòng để tra cứu BHYT tương ứng.</span>}
        </nav>
      </section>

      {tab.ybAction && tab.ybColumns && (
        <section aria-label={tab.ybTitle} className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">{tab.ybTitle}</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor={`combination-datasource-${tab.id}`}
                className="mb-1 block text-sm text-slate-600"
              >
                Nguồn dữ liệu
              </label>
              <select
                id={`combination-datasource-${tab.id}`}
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
                  className={inputCls}
                  value={gjybdm}
                  placeholder={tab.gjybdmHint}
                  onChange={(e) => setGjybdm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter')
                      void loadYb({ gjybdm, pzwh, ypmc, dataSource });
                  }}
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
                  className={inputCls}
                  value={pzwh}
                  placeholder={tab.pzwhLabel}
                  onChange={(e) => setPzwh(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter')
                      void loadYb({ gjybdm, pzwh, ypmc, dataSource });
                  }}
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
                  className={inputCls}
                  value={ypmc}
                  placeholder={tab.ypmcLabel}
                  onChange={(e) => setYpmc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter')
                      void loadYb({ gjybdm, pzwh, ypmc, dataSource });
                  }}
                />
              </div>
            )}
            <button
              type="button"
              className={btnCls}
              onClick={() => void loadYb({ gjybdm, pzwh, ypmc, dataSource })}
            >
              Tìm kiếm
            </button>
          </div>
          <Grid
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
          <p className="text-sm text-slate-600" aria-live="polite">
            {/* dot-2657 X-36: nhãn đếm chỉ khi tra xong không lỗi —
                lúc tải không stale lọc cũ, lỗi không "0 dòng" giả. */}
            {ybSearched && !ybLoading && !ybError
              ? `${ybRows.length} dòng BHYT (tối đa 200 dòng như hệ thống gốc). `
              : ''}
            Chỉ đọc để đối chiếu — lưu đối mã BHYT chưa mở ở cổng mới.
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
                : 'inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'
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
