import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * dot-3368 (vòng 4 web-base-web, slice 3/6): hero + thẻ dùng chung cho
 * dữ liệu cơ bản / danh mục thuốc / danh mục thu phí — premium ocean
 * xanh biển + trắng nghiêm túc, cùng tông trang chủ (dot-3357):
 * nền gradient #073B5C → #0A4D73, chữ trắng, eyebrow #9CCFE8.
 * Vòng 18 S3 (senior tự duyệt): bỏ vòng tròn trang trí, thêm vạch
 * accent #1283C3 + bóng token ocean — nghiêm túc HIS, không sặc.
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
    <header className="relative mb-6 overflow-hidden rounded-2xl border border-[#0A4D73] bg-gradient-to-br from-[#073B5C] to-[#0A4D73] p-5 shadow-[var(--his-shadow-md)] sm:p-6">
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[#1283C3]" />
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
            className="mt-4 max-w-3xl rounded-xl border border-white/30 border-l-4 border-l-[#1283C3] bg-white/10 px-3 py-2 text-sm leading-relaxed text-white"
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
      className="mt-6 min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-sm sm:p-5 border-t-4 border-t-[#1283C3]"
    >
      {children}
    </section>
  );
}
