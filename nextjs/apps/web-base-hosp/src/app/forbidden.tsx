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
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-8 text-center">
      <p className="text-sm font-semibold tracking-wide text-teal-700">403</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Không có quyền truy cập</h1>
      <p className="mt-2 text-sm text-slate-600">
        Tài khoản hiện tại không có quyền mở nội dung này trong cổng Base HOSP. Nếu công việc cần quyền này, liên
        hệ quản trị hệ thống và cung cấp mã tài khoản cùng chức năng cần dùng — không gửi mật khẩu. Hoặc đăng nhập
        bằng tài khoản khác có quyền.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
      >
        Về trang tổng quan
      </a>
      <a
        href="/login"
        className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
      >
        Đăng nhập tài khoản khác
      </a>
    </main>
  );
}
