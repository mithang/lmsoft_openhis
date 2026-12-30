/**
 * dot-3371 (vòng 5 web-base-web, slice 3/6): dải hướng dẫn nhanh premium
 * ocean dùng chung cho danh mục thuốc / danh mục thu phí / phục hồi /
 * cấu hình toàn cục. Chỉ trình bày: các bước thao tác đánh số + gợi ý
 * xử lý khi bảng trống hoặc lỗi tải, tiếng Việt có dấu. Không đổi
 * logic/API/dữ liệu của trang gọi; trạng thái rỗng/lỗi thật vẫn do
 * bảng dùng chung (globals.css dot-3358) hiển thị kèm nút Thử lại.
 */
export function PremiumGuideStrip({
  steps,
  emptyHint,
}: {
  steps: string[];
  emptyHint: string;
}) {
  return (
    <div className="mb-5 min-w-0 rounded-2xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] p-4 shadow-[var(--his-shadow-sm)] sm:p-5 border-l-4 border-l-[#1283C3]">
      <p className="text-sm font-semibold uppercase tracking-wide text-[var(--his-ocean-deep)]">
        Cách dùng nhanh
      </p>
      <ol className="mt-3 grid min-w-0 gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step} className="flex min-w-0 items-start gap-2.5 rounded-xl border border-[var(--his-ocean-border)] bg-white p-3 shadow-[var(--his-shadow-sm)]">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[image:var(--his-gradient-primary)] text-sm font-bold text-white shadow-[var(--his-shadow-sm)]"
            >
              {index + 1}
            </span>
            <span className="min-w-0 text-sm leading-relaxed text-[var(--his-ocean-text)]">
              {step}
            </span>
          </li>
        ))}
      </ol>
      <p
        role="note"
        className="mt-4 rounded-xl border border-[var(--his-ocean-border)] bg-white px-3 py-2 text-sm leading-relaxed text-[var(--his-ocean-deep)]"
      >
        {emptyHint}
      </p>
    </div>
  );
}
