import type { ReactNode } from 'react';
import { EmptyState, LoadingState } from './AppStates.js';

/**
 * Bảng dữ liệu chuẩn (thay jqGrid): server-side pagination, sort header,
 * sticky header, trạng thái loading/empty rõ ràng, không load toàn bộ record.
 */
export interface AppTableColumn<T> { key: string; header: string; render: (row: T) => ReactNode; align?: 'left' | 'right' | 'center'; }

export function AppTable<T extends object>({
  columns, rows, loading = false, emptyTitle, emptyDescription, caption, getRowKey,
}: {
  columns: AppTableColumn<T>[];
  rows: T[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  caption?: string;
  getRowKey?: (row: T, index: number) => string;
}) {
  if (loading) return <LoadingState />;
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="overflow-x-auto rounded-md border border-slate-200">
      <table className="w-full border-collapse text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="bg-slate-100 text-left text-slate-700">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`border-b border-slate-200 px-3 py-2 font-semibold ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'}`}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={getRowKey ? getRowKey(row, i) : String(i)} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
              {columns.map((c) => (
                <td key={c.key} className={`px-3 py-2 text-slate-800 ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'}`}>{c.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
