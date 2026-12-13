'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AppButton, AppTable, ErrorState, LoadingState } from '@his-next/ui-web';

/**
 * Khung duyệt dữ liệu chỉ-đọc từ WebAPI.Manage (dot-60) — dùng chung cho 5 trang:
 * form tìm kiếm (đúng tên field gốc) + bảng + chi tiết dòng chọn + phân trang
 * client 5 dòng/trang (dữ liệu demo ít — đủ để phân trang hoạt động thật).
 * Đủ 4 trạng thái: loading / empty / error / success. Không nút ghi.
 *
 * QUAN TRỌNG (RSC): mọi prop từ Server Component sang Client Component phải
 * serializable — cột/chi tiết khai bằng TÊN FIELD (không truyền function
 * render/getRowKey). Next.js cấm truyền function qua ranh giới server/client.
 */

export interface BrowseField {
  name: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date';
  options?: { value: string; label: string }[];
}

/** Một cột/dòng chi tiết — chỉ lấy giá trị từ field của dòng, không function. */
export interface BrowseCell {
  /** key hiển thị (duy nhất trong danh sách). */
  key: string;
  /** Nhãn cột / nhãn chi tiết. */
  label: string;
  /** Một field (vd Yzmc). */
  field?: string;
  /** Nhiều field nối bằng " / " (vd [BedCode, BedName]). */
  fields?: string[];
  /** Ánh xạ giá trị thô → nhãn hiển thị (vd {1: "Gốc"}). */
  map?: Record<string, string>;
  /** Thụt lề + tiền tố "↳" khi field này khác "1" (dùng cho cây: con thụt vào). */
  indentIfNotRoot?: string;
}

export interface ManageBrowseProps {
  /** BFF route GET (vd /api/qc/chan-doan). */
  apiPath: string;
  /** Param mặc định lúc mở trang (lấy từ probe). */
  defaultParams: Record<string, string>;
  fields: BrowseField[];
  columns: BrowseCell[];
  details: BrowseCell[];
  /** Field làm key dòng (vd ["Zyh"] hoặc ["Xmdm","Kssj"]). */
  rowKeyFields: string[];
  caption: string;
  emptyTitle: string;
  emptyDescription: string;
  searchLabel: string;
}

type Row = Record<string, unknown>;

const PAGE_SIZE = 5;

function fmt(v: unknown): string {
  return v === null || v === undefined || v === '' ? '—' : String(v);
}

function cellText(row: Row, cell: BrowseCell): string {
  let s: string;
  if (cell.fields && cell.fields.length > 0) {
    const parts = cell.fields.map((f) => fmt(row[f])).filter((p) => p !== '—');
    s = parts.length > 0 ? parts.join(' / ') : '—';
  } else if (cell.field) {
    s = fmt(row[cell.field]);
  } else {
    s = '—';
  }
  if (cell.map && s !== '—') s = cell.map[s] ?? s;
  return s;
}

function cellNode(row: Row, cell: BrowseCell): ReactNode {
  const s = cellText(row, cell);
  if (cell.indentIfNotRoot && String(row[cell.indentIfNotRoot] ?? '') !== '1') {
    return <span style={{ paddingLeft: 16 }}>↳ {s}</span>;
  }
  return s;
}

export function ManageBrowse({
  apiPath,
  defaultParams,
  fields,
  columns,
  details,
  rowKeyFields,
  caption,
  emptyTitle,
  emptyDescription,
  searchLabel,
}: ManageBrowseProps) {
  const [params, setParams] = useState<Record<string, string>>(defaultParams);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Row | null>(null);
  const [page, setPage] = useState(1);

  const fetchRows = useCallback(
    async (p: Record<string, string>) => {
      setLoading(true);
      setError(null);
      setSelected(null);
      setPage(1);
      try {
        const qs = new URLSearchParams(Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '')));
        const res = await fetch(`${apiPath}?${qs.toString()}`);
        const json = (await res.json()) as { ok: boolean; data?: Row[]; error?: string };
        if (!res.ok || !json.ok) throw new Error(json.error ?? `Tải dữ liệu thất bại (HTTP ${res.status})`);
        setRows(Array.isArray(json.data) ? json.data : []);
      } catch (e) {
        setRows(null);
        setError(e instanceof Error ? e.message : 'Không tải được dữ liệu');
      } finally {
        setLoading(false);
      }
    },
    [apiPath],
  );

  useEffect(() => {
    void fetchRows(defaultParams);
    // Chỉ tải 1 lần lúc mở trang với param mặc định.
  }, []);

  const totalPages = Math.max(1, Math.ceil((rows?.length ?? 0) / PAGE_SIZE));
  const pageRows = (rows ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void fetchRows(params);
  }

  function rowKey(row: Row, index: number): string {
    const parts = rowKeyFields.map((f) => fmt(row[f])).filter((p) => p !== '—');
    return parts.length > 0 ? `${parts.join('-')}-${index}` : String(index);
  }

  return (
    <div className="mt-4" data-testid="manage-browse">
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
      >
        {fields.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map((f) => (
              <label key={f.name} className="flex flex-col gap-1 text-sm font-medium text-slate-800">
                {f.label}
                {f.options ? (
                  <select
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
                  >
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type === 'date' ? 'date' : 'text'}
                    value={params[f.name] ?? ''}
                    onChange={(e) => setParams({ ...params, [f.name]: e.target.value })}
                    placeholder={f.placeholder}
                    className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
                  />
                )}
              </label>
            ))}
          </div>
        ) : null}
        <div>
          <AppButton type="submit" loading={loading}>
            {searchLabel}
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="manage-browse-result">
        {loading ? (
          <LoadingState label="Đang tải dữ liệu thật từ WebAPI.Manage..." />
        ) : error ? (
          <ErrorState title="Không tải được dữ liệu" description={error} onRetry={() => void fetchRows(params)} />
        ) : (
          <>
            <p className="mb-2 text-sm text-slate-600" data-testid="manage-browse-count">
              {(rows?.length ?? 0) === 0
                ? 'Không tìm thấy dòng dữ liệu nào với điều kiện trên.'
                : `Tìm thấy ${rows?.length} dòng dữ liệu thật.`}
            </p>
            <AppTable
              caption={caption}
              columns={[
                ...columns.map((c) => ({
                  key: c.key,
                  header: c.label,
                  render: (row: Row) => cellNode(row, c),
                })),
                {
                  key: '__detail',
                  header: 'Chi tiết',
                  render: (row: Row) => (
                    <AppButton variant="secondary" onClick={() => setSelected(row)}>
                      Xem
                    </AppButton>
                  ),
                },
              ]}
              rows={pageRows}
              getRowKey={(row, i) => rowKey(row, (page - 1) * PAGE_SIZE + i)}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
            />
            {(rows?.length ?? 0) > PAGE_SIZE ? (
              <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="manage-pagination">
                <AppButton variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Trang trước
                </AppButton>
                <span className="text-sm text-slate-700">
                  Trang {page} / {totalPages}
                </span>
                <AppButton variant="secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  Trang sau
                </AppButton>
              </div>
            ) : null}
          </>
        )}
      </div>

      {selected ? (
        <section
          aria-label="Chi tiết dòng đã chọn"
          data-testid="manage-detail"
          className="mt-4 rounded-md border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Chi tiết</h2>
            <AppButton variant="secondary" onClick={() => setSelected(null)}>
              Đóng
            </AppButton>
          </div>
          <dl className="mt-3 grid gap-2 md:grid-cols-2">
            {details.map((d) => (
              <div key={d.key} className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{d.label}</dt>
                <dd className="break-words text-sm text-slate-800">{cellText(selected, d)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}
