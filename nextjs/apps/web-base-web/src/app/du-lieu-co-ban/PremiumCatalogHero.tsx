import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * Vòng 37 S2 web-base-web — đầu trang danh mục theo mẫu 3 đã chọn:
 * trắng chủ đạo, một xanh duy nhất #003087, viền xám mỏng #D0D7DE,
 * phẳng và nghiêm túc, nội dung rộng hết màn hình không gom giữa.
 * Giữ nguyên tên export, props, logic, dữ liệu và data-testid của
 * trang gọi; chỉ đổi trình bày. Vòng 42 S4: liên kết quay lại
 * thêm outline đặc 2px #003087 kèm ring cho forced-colors.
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
    <header className="mb-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-6">
      <div className="flex min-w-0 items-start gap-5">
        <div className="min-w-0 flex-1">
          {backHref && backLabel ? (
            <Link
              prefetch={false}
              href={backHref}
              className="mb-4 inline-flex min-h-[44px] items-center gap-2.5 rounded-sm border border-[#768692] bg-white px-3.5 text-sm font-semibold text-[#003087] outline-none transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-base leading-none text-[#003087]"
              >
                ←
              </span>
              {backLabel}
            </Link>
          ) : null}
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#003087]">
            {eyebrow}
          </p>
          <span aria-hidden="true" className="mt-3 block h-1 w-16 bg-[#003087]" />
          <h1
            className="mt-3 break-words text-2xl font-bold leading-tight tracking-tight text-[#212b32] sm:text-3xl"
            data-testid={titleTestId}
          >
            {title}
          </h1>
          {intro ? (
            <div className="mt-3 w-full text-base leading-relaxed text-[#4c6272]">{intro}</div>
          ) : null}
          {note ? (
            <p
              className="mt-5 flex w-full items-start gap-3 rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm leading-relaxed text-[#212b32]"
              data-testid={noteTestId}
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087]"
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
          className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-[#003087] md:flex"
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

/** Khung trắng phẳng bọc nội dung danh mục; min-w-0 để bảng cuộn trong khung, không tràn ngang trang trên mobile. */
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
      className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5"
    >
      {children}
    </section>
  );
}
