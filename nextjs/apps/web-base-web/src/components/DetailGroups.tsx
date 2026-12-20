/**
 * Nhóm chi tiết chỉ-đọc (Server Component, dot-62) — render các nhóm
 * field dạng definition list. Giá trị đã format thành chuỗi ở page;
 * field null/rỗng hiện "—", không bịa giá trị.
 */

import { formatCellValue } from '@his-next/i18n';
import { isNonFiniteText } from '@/lib/identity-text';

export interface DetailGroup {
  title: string;
  rows: { label: string; value: string }[];
}

export function fmtDetail(v: unknown, key?: string): string {
  // dot-2054: chi tiết hết JSON object/'true' thô/Infinity/trắng
  // (dot-2057 formatCellValue dùng chung cũng '—' object/trắng/
  // Infinity); bool giữ Có/Không, scalar thật qua format gốc.
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (typeof v === 'number')
    return Number.isFinite(v) ? formatCellValue(v, key) : '—';
  if (typeof v === 'string') {
    const t = v.trim();
    if (t === '' || isNonFiniteText(t)) return '—';
    return formatCellValue(t, key);
  }
  return '—';
}

export function DetailGroups({ groups }: { groups: DetailGroup[] }) {
  return (
    <div className="mt-4 flex flex-col gap-6" data-testid="detail-groups">
      {groups.map((g) => (
        <section
          key={g.title}
          aria-label={g.title}
          className="rounded-md border border-slate-200 bg-white p-4"
        >
          <h2 className="text-lg font-semibold text-slate-900">{g.title}</h2>
          <dl className="mt-3 grid gap-2 md:grid-cols-2">
            {g.rows.map((r) => (
              <div key={r.label} className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{r.label}</dt>
                <dd className="break-words text-sm text-slate-800">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
