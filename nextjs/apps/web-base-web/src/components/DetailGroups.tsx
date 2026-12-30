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
  // Vòng 27 S2 (senior tự duyệt, docs/round27-s2-premium.md): khung
  // rỗng viền đứt ocean căn giữa có chiều cao tối thiểu, giữ nguyên
  // câu chữ và data-testid.
  if (groups.length === 0) {
    return (
      <p role="status" data-testid="detail-groups-empty" className="mt-4 flex min-h-[88px] items-center justify-center rounded-[var(--his-radius-lg)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-semibold text-[var(--his-ocean-deep)]">
        Chưa có thông tin chi tiết để hiển thị.
      </p>
    );
  }
  // Vòng 13 S6 (senior tự duyệt, mẫu thẻ chi tiết HIS/EMR): đầu
  // nhóm có vạch xanh biển + số mục, nhãn không ép chữ hoa (dấu
  // tiếng Việt dễ đọc hơn), nhóm không dòng và giá trị trắng hiện
  // tường minh thay khoảng trống; khóa React kèm chỉ số để hai
  // nhóm/nhãn trùng tên không va nhau. Chỉ trình bày, không đổi
  // dữ liệu gốc.
  // Vòng 27 S2 premium ocean (senior tự duyệt): mỗi nhóm thành thẻ
  // trắng vạch gradient xanh biển trên đỉnh thẻ, dòng phân loại
  // "Chi tiết · Chỉ đọc" + tiêu đề đậm phân cấp + huy hiệu đếm mục
  // viền ocean số vi-VN đều cột; các dòng thông tin thành thẻ nhỏ
  // trắng vạch trái trên panel xanh rất nhạt, nhãn kèm điểm nhấn
  // trang trí, giá trị đậm đều cột. Không đổi dữ liệu gốc, nhãn
  // truy cập hay data-testid; component chỉ đọc, không phần tử
  // tương tác nên đích chạm áp cho huy hiệu/thẻ dòng (≥44px).
  return (
    <div className="mt-4 flex flex-col gap-6" data-testid="detail-groups">
      {groups.map((g, gi) => (
        <section
          key={`${g.title}-${gi}`}
          aria-labelledby={`detail-group-title-${gi}`}
          className="relative min-w-0 overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)] sm:p-5 sm:pt-6"
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--his-ocean-border)] pb-3">
            <div className="min-w-0 border-l-4 border-l-[var(--his-ocean-primary)] pl-3">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--his-ocean-primary)]">
                Chi tiết · Chỉ đọc
              </p>
              <h2 id={`detail-group-title-${gi}`} className="mt-1 min-w-0 break-words text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]">{g.title}</h2>
            </div>
            <span className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--his-ocean-header)]">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
              {g.rows.length.toLocaleString('vi-VN')} mục thông tin
            </span>
          </div>
          {g.rows.length === 0 ? (
            <p role="status" className="mt-3 flex min-h-[72px] items-center justify-center rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-3 py-4 text-center text-sm font-semibold text-[var(--his-ocean-deep)]">
              Nhóm này chưa có thông tin chi tiết.
            </p>
          ) : (
            <dl className="mt-3 grid gap-2 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-2 sm:p-3 md:grid-cols-2">
              {g.rows.map((r, ri) => (
                <div key={`${r.label}-${ri}`} className="flex min-h-[44px] min-w-0 flex-col justify-center gap-0.5 rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-accent)] bg-white px-3 py-2 transition hover:border-l-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)]">
                  <dt className="flex min-w-0 items-center gap-2 break-words text-xs font-bold text-[var(--his-ocean-text-muted)] [overflow-wrap:anywhere]">
                    <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--his-ocean-accent)]" />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">{r.label}</span>
                  </dt>
                  <dd className="break-words pl-3.5 text-sm font-semibold leading-6 tabular-nums text-[var(--his-ocean-text)] [overflow-wrap:anywhere]">{r.value.trim() === '' ? '—' : r.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}
    </div>
  );
}
