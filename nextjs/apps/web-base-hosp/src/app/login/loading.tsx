/**
 * dot-3055 (slice6 demo-ready audit): khung chờ riêng cho màn đăng
 * nhập, ghi đè khung chờ gốc (src/app/loading.tsx) để khách chưa
 * đăng nhập không thấy khung thanh bên quản trị trước biểu mẫu
 * đăng nhập. Đúng hình thẻ đăng nhập, nhãn tiếng Việt có dấu,
 * role="status" cho trình đọc màn hình, khung xương trang trí
 * aria-hidden và tôn trọng giảm chuyển động qua his-skeleton.
 * Chỉ trình bày: không biểu mẫu giả, không nút bấm giả.
 */
export default function LoginLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-screen items-center justify-center px-4 py-8"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-md">
        <div className="flex items-center gap-3">
          {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
          <img src="/icon.svg" alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
          <div className="min-w-0">
            <p className="text-xl font-bold text-slate-900">Viet HIS — Quản trị bệnh viện</p>
            <p className="text-sm text-slate-600">Đang tải trang đăng nhập…</p>
          </div>
        </div>
        <div aria-hidden="true" className="mt-6 flex flex-col gap-4">
          <span className="his-skeleton h-11 w-full" />
          <span className="his-skeleton h-11 w-full" />
          <span className="his-skeleton h-11 w-full" />
        </div>
      </div>
    </main>
  );
}
