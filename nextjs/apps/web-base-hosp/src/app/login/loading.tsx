/**
 * dot-3055 (slice6 demo-ready audit): khung chờ riêng cho màn đăng
 * nhập, ghi đè khung chờ gốc (src/app/loading.tsx) để khách chưa
 * đăng nhập không thấy khung thanh bên quản trị trước biểu mẫu
 * đăng nhập. Đúng hình thẻ đăng nhập, nhãn tiếng Việt có dấu,
 * role="status" cho trình đọc màn hình, khung xương trang trí
 * aria-hidden và tôn trọng giảm chuyển động qua his-skeleton.
 * Chỉ trình bày: không biểu mẫu giả, không nút bấm giả.
 *
 * dot-3337 OCEAN: xanh biển đậm #073B5C/#0A4D73 + trắng sạch,
 * accent #1283C3 — bỏ teal/emerald/cầu vồng. Cột thương hiệu
 * #073B5C→#0A4D73 chữ trắng (11,74:1 / 9,04:1, đạt AA), cột
 * biểu mẫu trắng trong; điện thoại xếp chồng, không tràn ngang.
 * Chỉ trình bày khung chờ: không biểu mẫu/nút giả, chức năng
 * đăng nhập thật nằm ở LoginForm (ngoài phạm vi slice này).
 */
export default function LoginLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="his-login-shell relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#F2F8FC] px-4 py-8 sm:px-6"
      style={{ backgroundColor: '#F2F8FC' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#1283C3]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-[#0A4D73]/10 blur-3xl"
      />
      <div className="his-login-card relative grid w-full min-w-0 max-w-5xl overflow-hidden lg:grid-cols-[1.08fr_1fr]">
        <section
          className="his-brand-panel relative min-w-0 bg-[#073B5C] p-6 pb-16 text-white sm:p-10 sm:pb-20"
          style={{ backgroundImage: 'linear-gradient(150deg, #073B5C 0%, #0A4D73 100%)' }}
        >
          <div aria-hidden="true" className="his-hero-pattern" />
          <div aria-hidden="true" className="his-hero-shade" />
          <div aria-hidden="true" className="his-hero-ecg">
            <svg viewBox="0 0 600 44" preserveAspectRatio="none" fill="none" aria-hidden="true">
              <path d="M0 26h90l14-14 18 24 14-10h84l14-18 20 28 14-10h92l14-14 18 24 14-10h194" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </div>
          <div aria-hidden="true" className="his-hero-rings -right-24 -top-24 h-64 w-64" />
          <div className="relative">
          <div className="flex min-w-0 items-center gap-3">
            {/* Biểu tượng chung Viet HIS (dot-3039), không phải logo bệnh viện cụ thể. */}
            <span className="his-logo-tile h-16 w-16 shrink-0">
              <img src="/icon.svg" alt="" width={48} height={48} className="h-12 w-12 shrink-0" />
            </span>
            <span className="his-eyebrow-pill his-chip-glass">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7FC4E8]" />
              Viet HIS
            </span>
          </div>
          <p className="his-hero-title mt-6 break-words text-[28px] sm:text-4xl">
            Viet HIS — Quản trị bệnh viện (Base HOSP)
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#E6F2F9]">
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
        <section className="his-form-panel his-form-accent min-w-0 bg-white p-6 sm:p-10" style={{ backgroundColor: '#FFFFFF' }}>
          <p className="text-2xl font-extrabold tracking-tight text-[#073B5C]">Đăng nhập</p>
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
