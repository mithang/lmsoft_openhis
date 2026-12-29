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
 *
 * dot-3293 (PREMIUM REDESIGN slice E, senior tự approve): thanh bên
 * thương hiệu gradient teal đậm như hero/sidebar thật, thanh tiến
 * trình không xác định ở đầu nội dung, skeleton shimmer tự chứa
 * (thẻ KPI có vòng biểu tượng + dòng bảng có ô), nhãn trạng thái rõ
 * tiếng Việt có dấu. Style tự chứa trong file này, tôn trọng
 * prefers-reduced-motion, khổ hẹp không tràn ngang. Vẫn chỉ trình
 * bày: không nút, không liên kết, không dữ liệu.
 */

const LOADING_CSS = `
.ld-shimmer{position:relative;overflow:hidden}
.ld-shimmer::after{content:"";position:absolute;inset:0;transform:translateX(-100%);
background:linear-gradient(90deg,transparent,rgba(255,255,255,.8),transparent);
animation:ld-shimmer 1.5s ease-in-out infinite}
@keyframes ld-shimmer{100%{transform:translateX(100%)}}
.ld-bar{position:relative;overflow:hidden;background:#ccfbf1}
.ld-bar::after{content:"";position:absolute;top:0;bottom:0;width:40%;border-radius:9999px;
background:linear-gradient(90deg,#0f766e,#14b8a6);animation:ld-bar 1.3s ease-in-out infinite}
@keyframes ld-bar{0%{left:-40%}100%{left:100%}}
.ld-pulse-dot{animation:ld-pulse 1.4s ease-in-out infinite}
@keyframes ld-pulse{0%,100%{opacity:1}50%{opacity:.35}}
.ld-fade-up{animation:ld-fade-up .45s ease-out both}
@keyframes ld-fade-up{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){
.ld-shimmer::after,.ld-bar::after,.ld-pulse-dot,.ld-fade-up{animation:none!important}
.ld-shimmer::after{display:none}
.ld-bar::after{left:0;width:100%}
}
`;

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-screen min-w-0 flex-col bg-slate-50 text-slate-900 lg:flex-row"
    >
      <style>{LOADING_CSS}</style>
      <div
        aria-hidden="true"
        className="relative overflow-hidden border-b border-teal-900/20 bg-gradient-to-br from-teal-950 via-teal-900 to-teal-800 px-4 py-4 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-teal-400/20 blur-2xl"
        />
        <div
          className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-cyan-300/10 blur-2xl"
        />
        <div className="relative flex min-w-0 items-center gap-3">
          {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-white/40">
            <img src="/icon.svg" alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold tracking-tight">Viet HIS — Base HOSP</p>
            <p className="text-xs text-teal-100/90">Quản trị bệnh viện</p>
          </div>
        </div>
        <div className="relative mt-6 hidden flex-col gap-2 lg:flex">
          <span className="his-skeleton ld-shimmer h-11 w-full rounded-xl bg-white/15" />
          <span className="his-skeleton ld-shimmer h-11 w-11/12 rounded-xl bg-white/10" />
          <span className="his-skeleton ld-shimmer h-11 w-full rounded-xl bg-white/10" />
          <span className="his-skeleton ld-shimmer h-11 w-4/5 rounded-xl bg-white/10" />
          <span className="his-skeleton ld-shimmer h-11 w-11/12 rounded-xl bg-white/10" />
        </div>
        <p className="relative mt-6 hidden items-center gap-2 text-xs text-teal-100/80 lg:mt-auto lg:flex">
          <span className="ld-pulse-dot h-2 w-2 shrink-0 rounded-full bg-teal-300" />
          Đang kết nối máy chủ bệnh viện…
        </p>
      </div>
      <main className="ld-fade-up mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6">
        <div aria-hidden="true" className="ld-bar h-1.5 w-full rounded-full" />
        <p className="mt-5 text-lg font-bold tracking-tight text-slate-900">Đang tải trang…</p>
        <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-600">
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
              className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <span className="his-skeleton ld-shimmer h-10 w-10 rounded-full" />
              <span className="his-skeleton ld-shimmer h-5 w-3/5 rounded-md" />
              <span className="his-skeleton ld-shimmer h-4 w-4/5 rounded-md" />
            </span>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="mt-4 flex w-full min-w-0 flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <span className="his-skeleton ld-shimmer h-10 w-full rounded-lg bg-teal-100/70" />
          {['w-full', 'w-11/12', 'w-full', 'w-4/5'].map((w, i) => (
            <span key={i} className={`flex min-w-0 items-center gap-3 ${w}`}>
              <span className="his-skeleton ld-shimmer h-9 w-9 shrink-0 rounded-full" />
              <span className="his-skeleton ld-shimmer h-9 min-w-0 flex-1 rounded-lg" />
              <span className="his-skeleton ld-shimmer hidden h-9 w-24 shrink-0 rounded-lg sm:block" />
            </span>
          ))}
        </div>
      </main>
    </div>
  );
}
