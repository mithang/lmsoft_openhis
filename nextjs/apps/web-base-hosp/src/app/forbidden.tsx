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
    <main className="flex min-h-dvh w-full flex-col px-4 py-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="w-full border border-[#D8DDE0] border-t-4 border-t-[#003087] bg-white text-left">
        <div className="border-b border-[#D8DDE0] bg-white px-5 py-6 sm:px-8">
          <div>
          <span aria-hidden="true" className="his-state-icon">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="12" cy="15.2" r="1.4" fill="currentColor" /></svg>
          </span>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[#4C6272]">Base HOSP · Quản trị bệnh viện</p>
      <p className="mt-2 text-5xl font-extrabold tracking-tight text-[#003087]">403</p>
                    </div></div><div className="px-5 py-6 sm:px-8">
      <h1 className="text-[clamp(1.375rem,6vw,1.75rem)] font-extrabold leading-tight tracking-tight text-slate-900">Không có quyền truy cập</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700">
        Tài khoản hiện tại không có quyền mở nội dung này trong cổng Base HOSP. Nếu công việc cần quyền này, liên
        hệ quản trị hệ thống và cung cấp mã tài khoản cùng chức năng cần dùng — không gửi mật khẩu. Hoặc đăng nhập
        bằng tài khoản khác có quyền.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] w-full touch-manipulation items-center justify-center rounded bg-[#003087] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#00215C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:w-auto"
      >
        Về trang tổng quan
      </a>
      <a
        href="/login"
        className="mt-3 inline-flex sm:mt-6 min-h-[44px] w-full touch-manipulation items-center justify-center rounded border border-[#003087] bg-white px-4 py-3 text-[15px] font-semibold text-[#003087] hover:bg-[#F0F4F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:ml-3 sm:w-auto"
      >
        Đăng nhập tài khoản khác
      </a>
      </div></div>
    </main>
  );
}
