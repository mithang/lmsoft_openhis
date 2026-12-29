/**
 * dot-3055 (slice6 demo-ready audit): khung chờ riêng cho màn đăng
 * nhập, ghi đè khung chờ gốc (src/app/loading.tsx) để khách chưa
 * đăng nhập không thấy khung thanh bên quản trị trước biểu mẫu
 * đăng nhập. Đúng hình thẻ đăng nhập, nhãn tiếng Việt có dấu,
 * role="status" cho trình đọc màn hình, khung xương trang trí
 * aria-hidden và tôn trọng giảm chuyển động qua his-skeleton.
 * Chỉ trình bày: không biểu mẫu giả, không nút bấm giả.
 *
 * dot-3308 (PREMIUM đăng nhập): khung chờ đồng bộ thẻ đăng nhập
 * hai cột thật — cột thương hiệu gradient teal đậm chữ trắng
 * tương phản cao (điểm sáng nhất #115e59, trắng 7,58:1), cột biểu
 * mẫu kính mờ đổ bóng sâu; điện thoại xếp chồng, không tràn ngang.
 */
export default function LoginLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-teal-100 via-slate-100 to-cyan-50 px-4 py-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-teal-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl"
      />
      <div className="relative grid w-full min-w-0 max-w-4xl overflow-hidden rounded-[28px] border border-white/70 bg-white/95 shadow-[0_32px_80px_-24px_rgba(4,47,46,0.45)] ring-1 ring-teal-950/10 backdrop-blur-xl lg:grid-cols-[1.05fr_1fr]">
        <section className="relative min-w-0 overflow-hidden bg-[linear-gradient(135deg,#042f2e,#134e4a_55%,#115e59)] p-6 text-white sm:p-10">
          <div aria-hidden="true" className="his-hero-shade" />
          <div aria-hidden="true" className="his-hero-rings -right-24 -top-24 h-64 w-64" />
          <div className="relative">
          <div className="flex min-w-0 items-center gap-3">
            {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg ring-1 ring-white/50">
              <img src="/icon.svg" alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold uppercase tracking-widest text-teal-100 ring-1 ring-inset ring-white/25">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
              Viet HIS
            </span>
          </div>
          <p className="mt-5 break-words text-2xl font-extrabold leading-snug tracking-tight text-white sm:text-[32px]">
            Viet HIS — Quản trị bệnh viện (Base HOSP)
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-teal-50">
            Đang tải trang đăng nhập…
          </p>
          <span aria-hidden="true" className="his-accent-line mt-4" />
          <div aria-hidden="true" className="mt-6 hidden flex-col gap-3 lg:flex">
            <span className="his-glass-card h-16 rounded-2xl bg-white/10 ring-1 ring-inset ring-white/25" />
            <span className="his-glass-card h-16 rounded-2xl bg-white/10 ring-1 ring-inset ring-white/25" />
            <span className="his-glass-card h-16 rounded-2xl bg-white/10 ring-1 ring-inset ring-white/25" />
          </div>
          </div>
        </section>
        <section className="his-form-accent min-w-0 bg-gradient-to-b from-white to-teal-50/70 p-6 sm:p-10">
          <p className="text-2xl font-extrabold tracking-tight text-slate-900">Đăng nhập</p>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
            Đang chuẩn bị biểu mẫu đăng nhập, vui lòng chờ trong giây lát.
          </p>
          <div aria-hidden="true" className="mt-6 flex flex-col gap-4">
            <span className="his-skeleton h-[52px] w-full rounded-xl" />
            <span className="his-skeleton h-[52px] w-full rounded-xl" />
            <span className="his-skeleton h-[52px] w-full rounded-xl" />
          </div>
        </section>
      </div>
    </main>
  );
}
