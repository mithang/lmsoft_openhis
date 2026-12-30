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
 * hình bố cục sắp hiện (thanh trên + menu ngang + nội dung chính)
 * để không nhảy
 * bố cục, nhãn tiếng Việt có dấu đọc được bằng trình đọc màn hình
 * (role="status", aria-live), khung xương trang trí ẩn khỏi cây
 * tiếp cận (aria-hidden) và tôn trọng giảm chuyển động qua lớp
 * his-skeleton trong globals.css. Chỉ trình bày: không dữ liệu,
 * không nút bấm, không đổi nghiệp vụ/đường dẫn/quyền.
 *
 * Tích hợp mẫu 3 (30/12/2026, docs/mau3-integration.md): thanh
 * trên xanh đậm phẳng một màu #003087, menu ngang trắng, không
 * sidebar, nội dung full màn hình (không max-width gom giữa),
 * khung chờ màu đặc nhịp mờ dần — cấm gradient/shimmer/kính mờ.
 * Vẫn chỉ trình bày: không nút, không liên kết, không dữ liệu.
 */
const LOADING_CSS = `
.ld-skeleton{background:#D8DDE0;animation:ld-pulse 1.4s ease-in-out infinite}
.ld-bar{position:relative;overflow:hidden;background:#D8DDE0}
.ld-bar::after{content:"";position:absolute;top:0;bottom:0;width:40%;
background:#003087;animation:ld-bar 1.3s ease-in-out infinite}
@keyframes ld-bar{0%{left:-40%}100%{left:100%}}
.ld-pulse-dot{animation:ld-pulse 1.4s ease-in-out infinite}
@keyframes ld-pulse{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){
.ld-skeleton,.ld-bar::after,.ld-pulse-dot{animation:none!important}
.ld-bar::after{left:0;width:100%}
}
`;

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-screen w-full min-w-0 flex-col bg-[#F0F4F5] text-[#212B32]"
    >
      <style>{LOADING_CSS}</style>
      {/* Thanh trên xanh đậm phẳng như Shell mẫu 3. */}
      <div aria-hidden="true" className="w-full bg-[#003087] px-4 py-3 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-white">
            <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold leading-tight">Viet HIS — Base HOSP</p>
            <p className="truncate text-sm text-white/85">Hệ thống quản trị bệnh viện</p>
          </div>
          <p className="ml-auto hidden items-center gap-2 text-xs text-white/85 sm:flex">
            <span className="ld-pulse-dot h-2 w-2 shrink-0 rounded-full bg-white" />
            Đang kết nối máy chủ bệnh viện…
          </p>
        </div>
      </div>
      {/* Menu ngang trắng: khung chờ các mục cấp một trải ngang. */}
      <div aria-hidden="true" className="flex w-full flex-wrap gap-2 border-b border-[#D8DDE0] bg-white px-4 py-2 sm:px-6">
        {['w-24', 'w-32', 'w-28', 'w-36', 'w-24', 'w-28'].map((w, i) => (
          <span key={i} className={`ld-skeleton h-8 ${w} rounded`} />
        ))}
      </div>
      <main className="w-full min-w-0 flex-1 px-4 py-4 sm:px-6 sm:py-6">
        <div aria-hidden="true" className="ld-bar h-1.5 w-full" />
        <p className="mt-4 text-xl font-bold tracking-tight text-[#212B32]">Đang tải trang…</p>
        <p className="mt-1 max-w-prose text-sm leading-relaxed text-[#4C6272]">
          Hệ thống đang lấy dữ liệu thật từ máy chủ. Vui lòng chờ trong giây lát, không cần bấm
          tải lại trang.
        </p>
        <div
          aria-hidden="true"
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="flex min-w-0 flex-col gap-3 rounded border border-[#D8DDE0] bg-white p-4"
            >
              <span className="ld-skeleton h-10 w-10 rounded" />
              <span className="ld-skeleton h-5 w-3/5 rounded" />
              <span className="ld-skeleton h-4 w-4/5 rounded" />
            </span>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="mt-4 flex w-full min-w-0 flex-col gap-2 rounded border border-[#D8DDE0] bg-white p-4"
        >
          <span className="ld-skeleton h-10 w-full rounded" />
          {['w-full', 'w-11/12', 'w-full', 'w-4/5'].map((w, i) => (
            <span key={i} className={`flex min-w-0 items-center gap-3 ${w}`}>
              <span className="ld-skeleton h-9 w-9 shrink-0 rounded" />
              <span className="ld-skeleton h-9 min-w-0 flex-1 rounded" />
              <span className="ld-skeleton hidden h-9 w-24 shrink-0 rounded sm:block" />
            </span>
          ))}
        </div>
      </main>
    </div>
  );
}
