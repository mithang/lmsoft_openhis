import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * dot-3368 (vòng 4 web-base-web, slice 3/6): hero + thẻ dùng chung cho
 * dữ liệu cơ bản / danh mục thuốc / danh mục thu phí — premium ocean
 * xanh biển + trắng nghiêm túc, cùng tông trang chủ (dot-3357):
 * nền gradient #073B5C → #0A4D73, chữ trắng, eyebrow #9CCFE8.
 * Vòng 18 S3 (senior tự duyệt): bỏ vòng tròn trang trí, thêm vạch
 * accent #1283C3 + bóng token ocean — nghiêm túc HIS, không sặc.
 * Vòng 33 S1 (senior tự duyệt, docs/round33-s1-premium.md): nâng họ
 * đầu trang danh mục lên cùng chuẩn vòng 29–32 — eyebrow thành huy
 * hiệu phạm vi 44px kèm điểm nhấn, huy chương biểu tượng danh mục
 * (chỉ trang trí, aria-hidden, ẩn trên màn hình hẹp), tiêu đề lớn
 * hơn trên màn hình rộng, ghi chú phạm vi có biểu tượng khiên và
 * đệm thoáng, thẻ nội dung có vạch gradient đỉnh. Chỉ trình bày:
 * không đổi logic/API/dữ liệu/data-testid của trang gọi; không chạm
 * họ tổ chức, từ điển, người dùng (các trang đó không dùng hero này,
 * dải hướng dẫn dùng chung với trang từ điển giữ nguyên).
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
    <header className="relative mb-6 overflow-hidden rounded-2xl border border-[#0A4D73] bg-gradient-to-br from-[#073B5C] to-[#0A4D73] via-[#0A5C8C] p-5 shadow-[var(--his-shadow-md)] sm:p-7">
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[#1283C3]" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-[image:var(--his-gradient-primary)] opacity-70"
      />
      <div className="relative flex min-w-0 items-start gap-5">
        <div className="min-w-0 flex-1">
          {backHref && backLabel ? (
            <Link
              prefetch={false}
              href={backHref}
              className="mb-4 inline-flex gap-2.5 min-h-[44px] items-center rounded-lg border border-white/40 bg-white/10 px-3.5 text-sm font-semibold text-white shadow-sm outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A4D73]"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-base leading-none"
              >
                ←
              </span>
              {backLabel}
            </Link>
          ) : null}
          <p className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-white/25 bg-[#073B5C]/60 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-wide text-[#9CCFE8]">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FC3E6]" />
            <span className="min-w-0 break-words">{eyebrow}</span>
          </p>
          <h1
            className="mt-3 break-words text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl"
            data-testid={titleTestId}
          >
            {title}
          </h1>
          {intro ? (
            <div className="mt-3 max-w-3xl text-base leading-relaxed text-[#EAF4FA]">{intro}</div>
          ) : null}
          {note ? (
            <p
              className="mt-5 flex max-w-3xl items-start gap-3 rounded-2xl border border-white/30 border-l-4 border-l-[#1283C3] bg-white/10 px-4 py-3 text-sm leading-relaxed text-white shadow-sm"
              data-testid={noteTestId}
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#DCEEF7]"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path
                    d="M12 3.5 5 6v5.2c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V6l-7-2.5Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m9.2 11.8 2 2 3.6-3.8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="min-w-0 self-center">{note}</span>
            </p>
          ) : null}
        </div>
        <span
          aria-hidden="true"
          className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-[#DCEEF7] shadow-sm md:flex"
        >
          <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" aria-hidden="true">
            <ellipse cx="12" cy="5.5" rx="7" ry="2.8" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M5 5.5v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path
              d="M5 11.5v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6"
              stroke="currentColor"
              strokeWidth="1.7"
            />
          </svg>
        </span>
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
      className="relative mt-6 min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 shadow-sm sm:p-5 border-t-4 border-t-[#1283C3]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-1 h-1 rounded-t-2xl bg-[image:var(--his-gradient-primary)]"
      />
      {children}
    </section>
  );
}
