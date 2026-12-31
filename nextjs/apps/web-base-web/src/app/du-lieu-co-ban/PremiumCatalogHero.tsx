import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * Vòng 37 S2 web-base-web — đầu trang danh mục theo mẫu 3 đã chọn:
 * trắng chủ đạo, một xanh duy nhất #003087, viền xám mỏng #D0D7DE,
 * phẳng và nghiêm túc, nội dung rộng hết màn hình không gom giữa.
 * Giữ nguyên tên export, props, logic, dữ liệu và data-testid của
 * trang gọi; chỉ đổi trình bày. Vòng 81 S2: bỏ vạch trang trí
 * ngắn, hộp biểu tượng quanh mũi tên/khiên và căn giữa dọc
 * của ghi chú — ghi chú hết ngang căn trái.
 * Vòng 42 S4: liên kết quay lại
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
      <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-5 bg-white text-left">
        <div className="w-full min-w-0 max-w-none text-left">
          {backHref && backLabel ? (
            <Link
              prefetch={false}
              href={backHref}
              className="mb-4 inline-flex min-h-[44px] items-center gap-2.5 rounded-sm border border-[#768692] bg-white px-3.5 text-sm font-semibold text-[#003087] outline-none transition-colors hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
            >
              <span aria-hidden="true" className="shrink-0 leading-none">←</span>
              {backLabel}
            </Link>
          ) : null}
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">
            {eyebrow}
          </p>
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
              className="mt-5 flex w-full min-w-0 max-w-none items-start gap-3 rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm leading-relaxed text-[#212b32] shadow-none"
              data-testid={noteTestId}
            >
              <span className="w-full min-w-0 max-w-none break-words text-left">{note}</span>
            </p>
          ) : null}
        </div>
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
