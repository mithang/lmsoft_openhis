import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * dot-3368 (vòng 4 web-base-web, slice 3/6): hero + thẻ dùng chung cho
 * dữ liệu cơ bản / danh mục thuốc / danh mục thu phí — premium ocean
 * xanh biển + trắng nghiêm túc, cùng tông trang chủ (dot-3357):
 * nền gradient #073B5C → #0A4D73, chữ trắng, eyebrow #9CCFE8.
 * Chỉ trình bày: không đổi logic/API/dữ liệu của trang gọi.
 */
export function PremiumCatalogHero({
  eyebrow,
  title,
  titleTestId,
  intro,
  note,
  noteTestId,
  backHref,
  backLabel,
}: {
  eyebrow: string;
  title: ReactNode;
  titleTestId?: string;
  intro?: ReactNode;
  note?: ReactNode;
  noteTestId?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <header className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-[#073B5C] to-[#0A4D73] p-5 shadow-md sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10"
      />
      <div className="relative min-w-0">
        {backHref && backLabel ? (
          <Link
            prefetch={false}
            href={backHref}
            className="mb-4 inline-flex min-h-[44px] items-center rounded-lg border border-white/40 bg-white/10 px-3 text-sm font-semibold text-white outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A4D73]"
          >
            ← {backLabel}
          </Link>
        ) : null}
        <p className="text-sm font-semibold uppercase tracking-wide text-[#9CCFE8]">{eyebrow}</p>
        <h1
          className="mt-1 break-words text-2xl font-bold leading-tight text-white sm:text-3xl"
          data-testid={titleTestId}
        >
          {title}
        </h1>
        {intro ? (
          <div className="mt-2 max-w-3xl text-base leading-relaxed text-[#EAF4FA]">{intro}</div>
        ) : null}
        {note ? (
          <p
            className="mt-4 max-w-3xl rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-sm leading-relaxed text-white"
            data-testid={noteTestId}
          >
            {note}
          </p>
        ) : null}
      </div>
    </header>
  );
}

/** Thẻ trắng ocean bọc nội dung danh mục; min-w-0 để bảng cuộn trong khung, không tràn ngang trang trên mobile. */
export function PremiumCatalogCard({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className="mt-6 min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-sm sm:p-5"
    >
      {children}
    </section>
  );
}
