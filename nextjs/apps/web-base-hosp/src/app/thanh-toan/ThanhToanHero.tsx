/**
 * dot-3305 (PREMIUM thanh toán, senior tự approve — nghiên cứu app
 * tương tự: admin console HIS/EMR hiện đại kiểu Epic/Oracle Health
 * và cổng quản trị Viettel/VNPT HIS dùng banner đầu trang gradient
 * đậm, biểu tượng mô-đun trong ô kính, thẻ chỉ số nổi và nhãn phạm
 * vi; NHS/GOV.UK giữ chữ rõ, tương phản cao, đích chạm ≥44px).
 *
 * Hero dùng riêng cho nhóm màn Thanh toán: chỉ trình bày. Tiêu đề
 * h1 giữ nguyên văn tên trang gốc; mô tả/chỉ số truyền từ từng
 * trang là thông tin thật của cấu hình màn hình đó (số trường trên
 * lưới/biểu mẫu, số trường bắt buộc, phạm vi tìm kiếm) — không
 * bịa số liệu nghiệp vụ, không thêm nút/chức năng, không đổi
 * dot-3314 (PREMIUM đợt 4): hero nhiều lớp (lưới chấm, vệt sáng
 * chéo, biểu tượng chìm khổ lớn, sóng đáy, viền gradient), thẻ
 * KPI kính có vòng trang trí + số tabular, dải quy trình đánh số
 * (flow) mô tả đúng thao tác thật của từng màn — chỉ trình bày.
 * API/route/quyền/form-binding của lưới và biểu mẫu bên dưới.
 * dot-3320 (PREMIUM đợt 5): bố cục tài chính hai cột trên màn rộng
 * (trái: tiêu đề/phạm vi, phải: panel kính chỉ số cấu hình với giá
 * trị căn phải tabular như sổ tài chính + pill đếm chỉ số thật),
 * lớp chéo/sọc/vòng đồng tâm, biểu tượng hiện cả mobile, quy trình
 * thẻ kính có nhãn Bước + mũi tên nối — chỉ trình bày.
 * dot-3330 (FIX PREMIUM KPI hero giường bệnh, web-checker FAIL 3 ô
 * trắng trống): nguyên nhân là lớp dùng chung `.his-kpi` trong
 * globals.css đặt `bg-white`, còn thẻ KPI ở đây từng dùng gradient
 * kính trắng mờ phủ lên nền trắng đó thành ô trắng đục, chữ trắng
 * thành trắng-trên-trắng. Sửa tại đúng component hero này (nằm
 * ngoài WardBedClient): thẻ KPI dùng
 * gradient đậm ĐỤC theo accent + nền khóa bg-slate-950 bên dưới,
 * số/nhãn chữ trắng tường minh, badge số thứ tự gradient sáng chữ
 * đậm, pill đếm nền trắng chữ slate-950 — mọi cặp màu đạt AA
 * >= 4.5 (điểm sáng nhất của gradient vẫn >= 8.4 so với trắng).
 * Chỉ trình bày: giữ nguyên dữ liệu highlights từng trang truyền
 * vào, không đổi API/chức năng/lưới/biểu mẫu bên dưới.
 * dot-3339 (OCEAN hero/KPI): bỏ accent cầu vồng/teal/emerald —
 * mọi accent cũ (giữ nguyên tên khóa để không đổi trang gọi) đều
 * ánh xạ về các sắc xanh biển đậm #073B5C/#0A4D73/trắng sạch,
 * điềm đạm nghiêm túc. Số KPI chữ trắng trên nền xanh biển đậm
 * đục (điểm sáng nhất #0B5A85 vẫn đạt AA so với trắng), pill/
 * chip/badge nền trắng chữ xanh biển đậm #073B5C — không còn
 * trắng-trên-trắng. Chỉ trình bày, giữ dữ liệu/chức năng.
 */

export type ThanhToanAccent =
  | 'teal'
  | 'cyan'
  | 'indigo'
  | 'violet'
  | 'emerald'
  | 'amber';

const ACCENTS: Record<
  ThanhToanAccent,
  { hero: string; glow: string; eyebrow: string; bar: string; step: string; kpi: string }
> = {
  // dot-3339: tên accent giữ nguyên (trang gọi không đổi) nhưng
  // mọi sắc đều là xanh biển đậm/trắng sạch, không cầu vồng.
  teal: {
    hero: 'from-[#052A42] via-[#073B5C] to-[#0A4D73] shadow-[#052A42]/40 ring-[#052A42]/40',
    glow: 'bg-[#9CCBE4]/20',
    eyebrow: 'text-[#073B5C]',
    bar: 'from-[#9CCBE4] via-white to-[#5FA8CC]',
    step: 'from-white to-[#EAF4FA] text-[#073B5C]',
    kpi: 'from-[#073B5C] via-[#0A4D73] to-[#0B5A85]',
  },
  cyan: {
    hero: 'from-[#062F4A] via-[#073B5C] to-[#0B5A85] shadow-[#052A42]/40 ring-[#052A42]/40',
    glow: 'bg-[#BFE0F0]/20',
    eyebrow: 'text-[#073B5C]',
    bar: 'from-white via-[#BFE0F0] to-[#5FA8CC]',
    step: 'from-white to-[#DCEFF7] text-[#073B5C]',
    kpi: 'from-[#062F4A] via-[#073B5C] to-[#0A4D73]',
  },
  indigo: {
    hero: 'from-[#052A42] via-[#073B5C] to-[#0A4D73] shadow-[#052A42]/40 ring-[#052A42]/40',
    glow: 'bg-[#9CCBE4]/20',
    eyebrow: 'text-[#073B5C]',
    bar: 'from-[#5FA8CC] via-[#BFE0F0] to-white',
    step: 'from-white to-[#EAF4FA] text-[#073B5C]',
    kpi: 'from-[#052A42] via-[#073B5C] to-[#0B567E]',
  },
  violet: {
    hero: 'from-[#073B5C] via-[#08466B] to-[#0A4D73] shadow-[#052A42]/40 ring-[#052A42]/40',
    glow: 'bg-[#BFE0F0]/20',
    eyebrow: 'text-[#073B5C]',
    bar: 'from-[#BFE0F0] via-white to-[#9CCBE4]',
    step: 'from-white to-[#DCEFF7] text-[#073B5C]',
    kpi: 'from-[#073B5C] via-[#08466B] to-[#0A4D73]',
  },
  emerald: {
    hero: 'from-[#062F4A] via-[#0A4D73] to-[#0B5A85] shadow-[#052A42]/40 ring-[#052A42]/40',
    glow: 'bg-[#9CCBE4]/20',
    eyebrow: 'text-[#073B5C]',
    bar: 'from-white via-[#9CCBE4] to-[#5FA8CC]',
    step: 'from-white to-[#EAF4FA] text-[#073B5C]',
    kpi: 'from-[#06405F] via-[#0A4D73] to-[#0B5A85]',
  },
  amber: {
    hero: 'from-[#052A42] via-[#073B5C] to-[#08466B] shadow-[#052A42]/40 ring-[#052A42]/40',
    glow: 'bg-[#BFE0F0]/20',
    eyebrow: 'text-[#073B5C]',
    bar: 'from-[#9CCBE4] via-[#DCEFF7] to-white',
    step: 'from-white to-[#DCEFF7] text-[#073B5C]',
    kpi: 'from-[#052A42] via-[#073B5C] to-[#0A4D73]',
  },
};

export interface ThanhToanHighlight {
  value: string;
  label: string;
}

export function ThanhToanHero({
  title,
  group,
  description,
  accent,
  iconPaths,
  highlights,
  chips,
  flow,
}: {
  title: string;
  group: string;
  description: string;
  accent: ThanhToanAccent;
  iconPaths: string[];
  highlights: ThanhToanHighlight[];
  chips: string[];
  /** dot-3314: các bước thao tác thật của màn hình, chỉ trình bày. */
  flow?: string[];
}) {
  const a = ACCENTS[accent];
  return (
    <header
      data-testid="thanh-toan-hero"
      className={`his-hero relative mb-6 overflow-hidden rounded-[24px] bg-gradient-to-br p-5 shadow-[0_36px_80px_-24px] ring-1 sm:rounded-[28px] sm:p-7 ${a.hero}`}
      data-premium="dot3314"
      data-premium-wave="dot3320"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full blur-3xl ${a.glow}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-3xl"
      />
      {/* dot-3314: lớp lưới chấm + vệt sáng chéo + biểu tượng chìm
          khổ lớn + sóng đáy — thuần trang trí, aria-hidden. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.55) 1px, transparent 0)',
          backgroundSize: '22px 22px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1/2 left-1/4 h-[160%] w-40 rotate-[24deg] bg-gradient-to-b from-white/15 via-white/5 to-transparent blur-xl"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute -bottom-10 -right-6 h-56 w-56 rotate-[-8deg] text-white/[0.07] sm:h-72 sm:w-72"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {iconPaths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full text-white/[0.06]"
        fill="currentColor"
      >
        <path d="M0 55 C240 15 420 85 720 50 C1020 15 1200 75 1440 35 L1440 90 L0 90 Z" />
      </svg>
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${a.bar}`}
      />
      {/* dot-3320: sọc chéo mảnh + vòng đồng tâm + vệt dọc trái +
          mép kính đáy — thuần trang trí, aria-hidden. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(115deg, rgba(255,255,255,0.7) 0 1px, transparent 1px 18px)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-16 h-64 w-64 rounded-full border border-white/15 shadow-[0_0_0_28px_rgba(255,255,255,0.04),0_0_0_64px_rgba(255,255,255,0.03)]"
      />
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${a.bar} opacity-80`}
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-6 bottom-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
      />
      <div className="relative">
        <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.7fr)] xl:items-start">
        <div className="min-w-0">
        <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white/30 via-white/15 to-white/5 text-white shadow-xl shadow-black/30 ring-1 ring-inset ring-white/50 backdrop-blur sm:h-16 sm:w-16 sm:rounded-[20px]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6 drop-shadow sm:h-8 sm:w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {iconPaths.map((d) => (
                <path key={d} d={d} />
              ))}
            </svg>
          </span>
          <div className="min-w-0">
            <p
              className={`inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] shadow-md shadow-black/20 ring-1 ring-inset ring-white ${a.eyebrow}`}
            >
              <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0A4D73] opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0A4D73]" />
              </span>
              {group} · Thanh toán · Base HOSP
            </p>
            <h1 className="mt-2 break-words text-[clamp(1.5rem,6vw,2.125rem)] font-extrabold leading-[1.08] tracking-tight text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]">
              {title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#EAF4FA] sm:text-[15px]">
              {description}
            </p>
          </div>
        </div>

        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Phạm vi màn hình" data-testid="thanh-toan-chips">
          {chips.map((chip) => (
            <li
              key={chip}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#073B5C] shadow-lg shadow-black/15 ring-1 ring-inset ring-white transition duration-300 hover:bg-[#EAF4FA]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-[#0A4D73]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {chip}
            </li>
          ))}
        </ul>

        </div>
        <div className="min-w-0 rounded-[22px] bg-[#052A42]/60 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_50px_-24px_rgba(0,0,0,0.7)] ring-1 ring-inset ring-white/20 backdrop-blur-md sm:p-4">
          <p className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-white">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-[#BFE0F0]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18" /><path d="M7 15v3M12 10v8M17 6v12" /></svg>
              Chỉ số cấu hình
            </span>
            <span className="inline-flex min-h-[28px] items-center rounded-full bg-white px-2.5 py-0.5 text-[12px] font-extrabold text-[#073B5C] shadow-md shadow-black/30 ring-1 ring-inset ring-white tabular-nums">
              {highlights.length} chỉ số
            </span>
          </p>
        <ul
          className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1"
          aria-label="Thông tin cấu hình màn hình"
        >
          {highlights.map((h, hi) => (
            <li
              key={h.label}
              data-testid="thanh-toan-kpi"
              className={`his-kpi group relative min-w-0 overflow-hidden rounded-2xl border-0 bg-[#073B5C] bg-gradient-to-br p-4 pt-5 text-right text-white shadow-xl shadow-black/40 ring-1 ring-inset ring-white/30 transition duration-300 hover:-translate-y-0.5 ${a.kpi}`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${a.bar}`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 -right-8 h-20 w-20 rounded-full border-[10px] border-white/10 transition duration-300 group-hover:scale-110"
              />
              <span
                aria-hidden="true"
                className={`absolute left-3 top-3 inline-flex h-6 min-w-[30px] items-center justify-center rounded-full bg-gradient-to-br px-1.5 text-[11px] font-extrabold tracking-wider shadow-md shadow-black/40 ring-1 ring-inset ring-white/50 tabular-nums ${a.step}`}
              >
                {String(hi + 1).padStart(2, '0')}
              </span>
              <p className="relative break-words pl-10 text-right text-[22px] font-extrabold leading-snug tracking-tight text-white tabular-nums [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">
                {h.value}
              </p>
              <p className="relative mt-1.5 border-t border-white/25 pt-1.5 text-right text-[13px] font-medium leading-snug text-white">
                {h.label}
              </p>
            </li>
          ))}
        </ul>
        </div>
        </div>

        {flow && flow.length > 0 ? (
          <ol
            data-testid="thanh-toan-flow"
            aria-label="Quy trình thao tác trên màn hình"
            className="relative mt-5 grid gap-2.5 rounded-[22px] bg-[#052A42]/60 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] ring-1 ring-inset ring-white/20 backdrop-blur-md sm:grid-cols-2 sm:p-4 xl:grid-cols-4"
          >
            {flow.map((step, i) => (
              <li key={step} className="relative flex min-w-0 items-start gap-3 rounded-2xl bg-white/[0.08] p-3 ring-1 ring-inset ring-white/15 transition duration-300 hover:bg-white/[0.14]">
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-extrabold shadow-lg shadow-black/30 ring-2 ring-white/40 ${a.step}`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#BFE0F0] tabular-nums">
                    Bước {i + 1}
                  </span>
                  <span className="mt-0.5 block text-[13px] font-semibold leading-snug text-white">
                    {step}
                  </span>
                </span>
                {i < flow.length - 1 ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute left-7 top-12 h-[calc(100%-2.5rem)] w-px bg-gradient-to-b from-white/40 to-transparent sm:hidden"
                    />
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="absolute -right-[17px] top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-white/70 xl:block"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </>
                ) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </header>
  );
}
