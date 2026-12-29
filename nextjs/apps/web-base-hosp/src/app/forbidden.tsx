/**
 * dot-2535 review79 X-19: boundary 403 của Next (authInterrupts).
 * Khi /forbidden (hoặc segment con sau này) gọi forbidden(), Next
 * render file này với HTTP 403 thật thay vì page thường 200 như
 * dot-2459/2532. UI giữ nguyên thiết kế dot-2532 (senior tự approve
 * r78, mẫu GOV.UK/NHS: mã trạng thái rõ, tiếng plain, việc gì xảy ra
 * + làm gì tiếp, hành động chính/phụ >=44px), không lộ chi tiết
 * quyền/lỗi/stack. Metadata title/noindex khai ở forbidden/page.tsx;
 * Next tự thêm noindex cho bề mặt auth-interrupt.
 */
export default function Forbidden() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-4 py-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
      <div className="his-surface his-premium-card w-full max-w-xl overflow-hidden !p-0 text-left sm:text-center">
        <div className="bg-gradient-to-br from-[#062F49] via-[#073B5C] to-[#0A4D73] relative overflow-hidden px-5 py-7 text-white sm:px-8">
          <div aria-hidden="true" className="his-hero-shade" />
          <div aria-hidden="true" className="his-hero-rings -right-16 -top-20 h-44 w-44" />
          <div className="relative">
          <span aria-hidden="true" className="his-state-icon">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="12" cy="15.2" r="1.4" fill="currentColor" /></svg>
          </span>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F4F9FC]">Base HOSP · Quản trị bệnh viện</p>
      <p className="mt-2 text-6xl font-extrabold tracking-tight drop-shadow-sm">403</p>
          <span aria-hidden="true" className="his-accent-line mt-3 sm:mx-auto" />
          </div></div><div className="px-5 py-6 sm:px-8">
      <h1 className="text-[clamp(1.375rem,6vw,1.75rem)] font-extrabold leading-tight tracking-tight text-slate-900">Không có quyền truy cập</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700">
        Tài khoản hiện tại không có quyền mở nội dung này trong cổng Base HOSP. Nếu công việc cần quyền này, liên
        hệ quản trị hệ thống và cung cấp mã tài khoản cùng chức năng cần dùng — không gửi mật khẩu. Hoặc đăng nhập
        bằng tài khoản khác có quyền.
      </p>
      <a
        href="/"
        className="his-btn-shine mt-6 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl bg-gradient-to-b from-[#0A4D73] to-[#073B5C] px-5 py-3 text-[15px] font-semibold text-white shadow-lg shadow-[#062F49]/20 hover:from-[#073B5C] hover:to-[#062F49] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073B5C] sm:w-auto"
      >
        Về trang tổng quan
      </a>
      <a
        href="/login"
        className="mt-3 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] font-semibold text-slate-800 shadow-sm hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073B5C] sm:ml-3 sm:w-auto"
      >
        Đăng nhập tài khoản khác
      </a>
      </div></div>
    </main>
  );
}
