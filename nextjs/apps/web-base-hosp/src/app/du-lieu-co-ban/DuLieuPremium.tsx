import type { ReactNode } from 'react';

/**
 * dot-3309 (PREMIUM dữ liệu cơ bản, senior tự approve theo mẫu trang
 * chủ đã merge): khung trình bày dùng chung cho 18 màn dữ liệu cơ
 * bản (thuốc, chẩn đoán, vật tư, thu phí, danh mục dùng chung…).
 * Trước đây các màn này chỉ có h1 + mô tả xám trên nền phẳng, trông
 * đơn giản/sơ sài so với trang chủ. Nay: hero gradient his-hero +
 * badge nhóm + thẻ tóm tắt kính mờ (chỉ trình bày phạm vi/nguồn/
 * thao tác suy từ chính màn hình, KHÔNG bịa số liệu), tra cứu và
 * quản trị bọc trong thẻ his-surface bo góc đổ bóng, cảnh báo là
 * thẻ amber có vạch trái. Chỉ trình bày: không đổi nghiệp vụ, API,
 * route, quyền, form-binding hay config của BaseCrudClient/
 * CatalogClient; giữ nguyên h1, mô tả, testid và liên kết cũ.
 */

export interface DuLieuHighlight {
  label: string;
  value: string;
}

export function DuLieuHero({
  badge,
  title,
  highlights,
  children,
}: {
  badge: string;
  title: string;
  highlights: DuLieuHighlight[];
  children?: ReactNode;
}) {
  return (
    <header className="his-hero relative mb-6 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#03201f] via-teal-900 to-[#0b5563] p-6 shadow-[0_28px_60px_-24px_rgba(4,47,46,0.65)] ring-1 ring-teal-950/40 sm:p-8">
      {/* Họa tiết chấm + quầng sáng trang trí như hero trang chủ,
          không tương tác, không che nội dung. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(204,251,241,0.9) 1px, transparent 0)',
          backgroundSize: '22px 22px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-cyan-400/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl"
      />
      <div className="relative">
        <p className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal-50 ring-1 ring-inset ring-white/25 backdrop-blur">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)]"
          />
          {badge}
        </p>
        <h1 className="mt-5 max-w-3xl text-[30px] font-extrabold leading-[1.12] tracking-tight text-white sm:text-[38px]">
          {title}
        </h1>
        {children ? (
          <div className="mt-3 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            {children}
          </div>
        ) : null}
        {/* Thẻ tóm tắt kính mờ: phạm vi/nguồn/thao tác của chính màn
            hình, không con số bịa; số thật (nếu có) nằm trong mô tả
            và lưới dữ liệu bên dưới như trước. */}
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item.label}
              className="flex min-w-0 flex-col rounded-2xl bg-white/10 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-inset ring-white/20 backdrop-blur-md"
            >
              <dt className="order-2 mt-1 block break-words text-xs font-medium leading-snug text-teal-50">
                {item.label}
              </dt>
              <dd className="order-1 break-words text-base font-extrabold leading-snug tracking-tight text-white sm:text-lg">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}

export function DuLieuSection({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title ?? eyebrow}
      className="his-surface mt-6 min-w-0 rounded-[20px] border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 p-4 shadow-[0_20px_48px_-28px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5 sm:p-6"
    >
      <div className="mb-4 flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 h-9 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-teal-500 to-cyan-600"
        />
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
            {eyebrow}
          </p>
          {title ? (
            <h2 className="mt-0.5 break-words text-lg font-bold tracking-tight text-slate-900">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {/* Thẻ quản trị/tra cứu bên trong tự có mt-4/mt-6; bỏ để không
          cộng dồn khoảng trắng với đầu thẻ his-surface. */}
      <div className="min-w-0 [&>section]:mt-0">{children}</div>
    </section>
  );
}

export function DuLieuAmberNote({
  testId,
  children,
}: {
  testId?: string;
  children: ReactNode;
}) {
  return (
    <p
      className="mt-6 flex items-start gap-3 rounded-[16px] border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50/90 px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm"
      data-testid={testId}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-extrabold text-white shadow-sm"
      >
        !
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}
