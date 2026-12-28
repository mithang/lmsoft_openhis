/**
 * dot-3055 (slice6 demo-ready audit, senior tự phê duyệt — ghi tại
 * docs/demo-ready-audit-dot3055.md): trước đợt này portal có 0 file
 * loading.tsx cho 69 trang, hầu hết là trang máy chủ force-dynamic
 * (trang chủ gọi song song nhiều nguồn dữ liệu) nên khi chuyển màn
 * trong buổi giới thiệu, người xem chỉ thấy màn hình cũ đứng yên,
 * không biết hệ thống đang tải hay đã treo.
 *
 * Mẫu admin console HIS/EMR hiện đại (Epic/Oracle Health) và
 * NHS/GOV.UK: phản hồi tức thì khi chuyển màn, khung xương đúng
 * hình bố cục sắp hiện (thanh bên + nội dung chính) để không nhảy
 * bố cục, nhãn tiếng Việt có dấu đọc được bằng trình đọc màn hình
 * (role="status", aria-live), khung xương trang trí ẩn khỏi cây
 * tiếp cận (aria-hidden) và tôn trọng giảm chuyển động qua lớp
 * his-skeleton trong globals.css. Chỉ trình bày: không dữ liệu,
 * không nút bấm, không đổi nghiệp vụ/đường dẫn/quyền.
 */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row"
    >
      <div
        aria-hidden="true"
        className="border-b border-slate-200 bg-white px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r"
      >
        <div className="flex items-center gap-3">
          {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
          <img src="/icon.svg" alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
          <div className="min-w-0">
            <p className="text-lg font-bold text-teal-800">Viet HIS — Base HOSP</p>
            <p className="text-xs text-slate-500">Quản trị bệnh viện</p>
          </div>
        </div>
        <div className="mt-6 hidden flex-col gap-2 lg:flex">
          <span className="his-skeleton h-11 w-full" />
          <span className="his-skeleton h-11 w-11/12" />
          <span className="his-skeleton h-11 w-full" />
          <span className="his-skeleton h-11 w-4/5" />
          <span className="his-skeleton h-11 w-11/12" />
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6">
        <p className="text-base font-semibold text-slate-800">Đang tải trang…</p>
        <p className="mt-1 max-w-prose text-sm text-slate-600">
          Hệ thống đang lấy dữ liệu thật từ máy chủ. Vui lòng chờ trong giây lát, không cần bấm
          tải lại trang.
        </p>
        <div aria-hidden="true" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <span className="his-skeleton h-28 w-full" />
          <span className="his-skeleton h-28 w-full" />
          <span className="his-skeleton h-28 w-full" />
        </div>
        <div aria-hidden="true" className="mt-4 flex w-full flex-col gap-2">
          <span className="his-skeleton h-9 w-full" />
          <span className="his-skeleton h-9 w-11/12" />
          <span className="his-skeleton h-9 w-full" />
          <span className="his-skeleton h-9 w-4/5" />
        </div>
      </main>
    </div>
  );
}
