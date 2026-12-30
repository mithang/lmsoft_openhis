/**
 * dot-3055 (slice6 demo-ready audit): khung chờ riêng cho màn đăng
 * nhập, ghi đè khung chờ gốc (src/app/loading.tsx) để khách chưa
 * đăng nhập không thấy khung thanh bên quản trị trước biểu mẫu
 * đăng nhập. Nhãn tiếng Việt có dấu, role="status" cho trình đọc
 * màn hình, khung xương trang trí aria-hidden.
 * Chỉ trình bày: không biểu mẫu giả, không nút bấm giả.
 *
 * Mẫu 3 (người dùng chọn, senior tự duyệt — docs/mau3-quyet-dinh.md):
 * đúng hình thẻ đăng nhập trắng hẹp của LoginForm, một điểm nhấn
 * xanh biển đậm #003087 ở vạch trên thẻ; cấm gradient/nhiều màu.
 * Khung xương đặc một màu xanh nhạt, nhịp mờ dần, tôn trọng giảm
 * chuyển động. Chức năng đăng nhập thật nằm ở LoginForm.
 */
export default function LoginLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-dvh items-center justify-center bg-white px-4 py-8 sm:px-6"
    >
      <style>{`
        .lg-skeleton{background:#d7e6ef;animation:lg-pulse 1.4s ease-in-out infinite}
        @keyframes lg-pulse{0%,100%{opacity:1}50%{opacity:.45}}
        @media (prefers-reduced-motion:reduce){.lg-skeleton{animation:none!important}}
      `}</style>
      <div className="w-full min-w-0 max-w-[26rem] border border-slate-200 border-t-4 border-t-[#003087] bg-white px-6 py-6 shadow-sm sm:px-8 sm:py-8">
        <div className="flex min-w-0 items-center gap-3">
          {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
          <span className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#C7DFEE] bg-[#F4F9FC]">
            <img src="/icon.svg" alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
          </span>
          <span className="min-w-0">
            <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#003087]">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]" />
              Viet HIS
            </span>
            <span className="mt-1 block text-sm text-slate-600">Cổng quản trị bệnh viện</span>
          </span>
        </div>
        <p className="mt-5 break-words text-[22px] font-extrabold leading-tight tracking-tight text-[#003087]">
          Viet HIS — Quản trị bệnh viện (Base HOSP)
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          Đang tải trang đăng nhập…
        </p>
        <p className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">Đăng nhập</p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
          Đang chuẩn bị biểu mẫu đăng nhập, vui lòng chờ trong giây lát.
        </p>
        <div aria-hidden="true" className="mt-6 flex flex-col gap-4">
          <span className="lg-skeleton h-[52px] w-full rounded-md" />
          <span className="lg-skeleton h-[52px] w-full rounded-md" />
          <span className="lg-skeleton h-[52px] w-full rounded-md" />
        </div>
      </div>
    </main>
  );
}
