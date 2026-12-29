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
          className="rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
        >
          <h2 className="text-lg font-semibold text-[var(--his-ocean-deep)]">{g.title}</h2>
          <dl className="mt-3 grid gap-2 md:grid-cols-2">
            {g.rows.map((r) => (
              <div key={r.label} className="flex min-w-0 flex-col gap-0.5 border-b border-[var(--his-ocean-border)] pb-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--his-ocean-text-muted)]">{r.label}</dt>
                <dd className="break-words text-sm text-[var(--his-ocean-text)]">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
