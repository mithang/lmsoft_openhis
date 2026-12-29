'use client';

/**
 * dot-3321 premium đợt 5 (Hệ thống/Từ điển/Thông báo/Sản phẩm/Phục
 * hồi): khối trình bày dùng chung trong phạm vi slice — dải chỉ số
 * thật, đầu mục có biểu tượng, biểu tượng trạng thái. Chỉ trình
 * bày: giá trị do màn hình truyền vào từ dữ liệu thật đang hiển
 * thị (chưa tải xong truyền dấu gạch, không bịa số), không gọi
 * API, không giữ trạng thái, không đổi id/testid/aria của màn gốc.
 */

const ICON_PATHS: Record<string, string[]> = {
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  book: ['M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20'],
  box: [
    'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z',
    'm3.3 7 8.7 5 8.7-5',
    'M12 22V12',
  ],
  check: ['M20 6 9 17l-5-5'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 6v6l4 2'],
  layers: ['m12 2 9 5-9 5-9-5 9-5Z', 'm3 12 9 5 9-5', 'm3 17 9 5 9-5'],
  list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  refresh: ['M21 12a9 9 0 1 1-6.2-8.6', 'M21 3v6h-6'],
  search: ['m21 21-4.3-4.3', 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z'],
  send: ['m22 2-7 20-4-9-9-4Z', 'M22 2 11 13'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z', 'm9 12 2 2 4-4'],
  users: [
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'M22 21v-2a4 4 0 0 0-3-3.87',
    'M16 3.13a4 4 0 0 1 0 7.75',
  ],
  alert: [
    'M12 9v4',
    'M12 17h.01',
    'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  ],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 16v-4', 'M12 8h.01'],
  inbox: [
    'M22 12h-6l-2 3h-4l-2-3H2',
    'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z',
  ],
};

export type PremiumIconName = keyof typeof ICON_PATHS;

export function PremiumIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: PremiumIconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(ICON_PATHS[name] ?? ICON_PATHS.info).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export type PremiumKpiItem = {
  label: string;
  value: string | number;
  note: string;
  icon: PremiumIconName;
};

/** Dải chỉ số thật: thẻ kính gradient, số lớn tabular, biểu tượng. */
export function PremiumKpiStrip({
  ariaLabel,
  items,
}: {
  ariaLabel: string;
  items: PremiumKpiItem[];
}) {
  return (
    <section
      aria-label={ariaLabel}
      className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4"
    >
      {items.map((item, index) => (
        <article
          key={item.label}
          className={`group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-br from-white via-[#F4F9FC]/70 to-[#F4F9FC]/50 p-4 shadow-sm ring-1 ring-white transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 ${
            items.length % 2 === 1 && index === items.length - 1
              ? 'col-span-2 xl:col-span-1'
              : ''
          }`}
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#C7DFEE]/30 blur-2xl transition group-hover:bg-[#C7DFEE]/50"
          />
          <div className="relative flex min-w-0 items-start justify-between gap-2">
            <p className="min-w-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]">
              {item.label}
            </p>
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]"
            >
              <PremiumIcon name={item.icon} className="h-[18px] w-[18px]" />
            </span>
          </div>
          <p className="relative mt-1 break-words text-[clamp(1.6rem,5vw,2.1rem)] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
            {item.value}
          </p>
          <p className="relative mt-2 text-sm leading-snug text-slate-600">
            {item.note}
          </p>
        </article>
      ))}
    </section>
  );
}

/** Đầu mục premium: biểu tượng gradient + tiêu đề + huy hiệu đếm. */
export function PremiumSectionHead({
  title,
  titleId,
  icon,
  badge,
  note,
}: {
  title: string;
  titleId?: string;
  icon: PremiumIconName;
  badge?: string;
  note?: string;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]"
      >
        <PremiumIcon name={icon} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="text-xl font-extrabold tracking-tight text-slate-900">
          {title}
        </h2>
        {note ? (
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{note}</p>
        ) : null}
      </div>
      {badge ? (
        <span className="inline-flex min-h-[36px] shrink-0 items-center rounded-full bg-[#0A4D73] px-3 py-1 text-sm font-bold text-white shadow-sm tabular-nums">
          {badge}
        </span>
      ) : null}
    </div>
  );
}

/** Biểu tượng trạng thái trống/lỗi/đang tải/thành công. */
export function PremiumStateIcon({
  variant,
}: {
  variant: 'empty' | 'error' | 'loading' | 'success';
}) {
  const tone =
    variant === 'error'
      ? 'bg-gradient-to-br from-red-600 to-red-800 shadow-red-900/20'
      : variant === 'empty'
        ? 'bg-gradient-to-br from-slate-500 to-slate-700 shadow-slate-900/20'
        : 'bg-gradient-to-br from-[#0A5C8C] to-[#062F49] shadow-[#062F49]/20';
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md ring-1 ring-white/40 ${tone} ${
        variant === 'loading' ? 'motion-safe:animate-spin' : ''
      }`}
    >
      <PremiumIcon
        name={
          variant === 'error'
            ? 'alert'
            : variant === 'loading'
              ? 'refresh'
              : variant === 'success'
                ? 'check'
                : 'inbox'
        }
      />
    </span>
  );
}
