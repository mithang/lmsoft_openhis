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
  // dot-3412: trạng thái rỗng ocean có hướng dẫn thay khoảng trắng lặng
  // (mẫu HIS/EMR), senior tự approve; chỉ trình bày, không đổi dữ liệu.
  if (groups.length === 0) {
    return (
      <p role="status" data-testid="detail-groups-empty" className="mt-4 rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
        Chưa có thông tin chi tiết để hiển thị.
      </p>
    );
  }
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
              <div key={r.label} className="flex min-w-0 flex-col gap-0.5 rounded-[var(--his-radius-sm)] border-b border-[var(--his-ocean-border)] px-2 pb-2 pt-1 transition hover:bg-[var(--his-ocean-bg)]">
                <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--his-ocean-text-muted)]">{r.label}</dt>
                <dd className="break-words text-sm font-medium text-[var(--his-ocean-text)]">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
