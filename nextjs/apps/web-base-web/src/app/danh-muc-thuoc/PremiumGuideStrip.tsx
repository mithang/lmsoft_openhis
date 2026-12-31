/**
 * Vòng 37 S2 web-base-web — dải hướng dẫn nhanh theo mẫu 3: trắng
 * chủ đạo, một xanh duy nhất #003087, viền xám mỏng #D0D7DE, phẳng
 * và nghiêm túc, rộng hết màn hình. Chỉ trình bày: các bước thao tác
 * đánh số + gợi ý xử lý khi bảng trống hoặc lỗi tải, tiếng Việt có
 * dấu. Không đổi logic, dữ liệu hay nội dung của trang gọi.
 */
export function PremiumGuideStrip({
  steps,
  emptyHint,
}: {
  steps: string[];
  emptyHint: string;
}) {
  return (
    <div className="mb-5 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-4 shadow-none sm:p-5">
      {/* Vòng 46 S3 (a11y): tiêu đề khối hướng dẫn là h2 thật để
          điều hướng bằng tiêu đề tới được, trước đây chỉ là đoạn
          văn in đậm nên trình đọc màn hình không thấy cấu trúc. */}
      <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">
        Cách dùng nhanh
      </h2>
      <ol className="mt-3 grid min-w-0 gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex min-w-0 items-start gap-2.5 rounded-sm border border-[#D0D7DE] bg-white p-3 shadow-none"
          >
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#003087] text-sm font-bold text-white"
            >
              {index + 1}
            </span>
            <span className="min-w-0 text-sm leading-relaxed text-[#212b32]">{step}</span>
          </li>
        ))}
      </ol>
      <p
        role="note"
        className="mt-4 rounded-sm border border-[#D0D7DE] bg-white px-3 py-2 text-sm leading-relaxed text-[#212b32]"
      >
        {emptyHint}
      </p>
    </div>
  );
}
