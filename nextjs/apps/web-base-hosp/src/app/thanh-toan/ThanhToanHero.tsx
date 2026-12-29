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
  { hero: string; glow: string; eyebrow: string; bar: string; step: string }
> = {
  teal: {
    hero: 'from-[#03201f] via-teal-900 to-[#0b5563] shadow-teal-950/40 ring-teal-950/40',
    glow: 'bg-teal-300/25',
    eyebrow: 'text-teal-200',
    bar: 'from-teal-300 via-cyan-300 to-emerald-300',
    step: 'from-teal-300 to-cyan-400 text-teal-950',
  },
  cyan: {
    hero: 'from-[#082f49] via-sky-900 to-cyan-800 shadow-sky-950/40 ring-sky-950/40',
    glow: 'bg-sky-300/25',
    eyebrow: 'text-sky-200',
    bar: 'from-sky-300 via-cyan-300 to-teal-300',
    step: 'from-sky-300 to-cyan-400 text-sky-950',
  },
  indigo: {
    hero: 'from-[#1e1b4b] via-indigo-900 to-violet-800 shadow-indigo-950/40 ring-indigo-950/40',
    glow: 'bg-indigo-300/25',
    eyebrow: 'text-indigo-200',
    bar: 'from-indigo-300 via-violet-300 to-cyan-300',
    step: 'from-indigo-300 to-violet-400 text-indigo-950',
  },
  violet: {
    hero: 'from-[#2e1065] via-purple-900 to-fuchsia-800 shadow-purple-950/40 ring-purple-950/40',
    glow: 'bg-fuchsia-300/25',
    eyebrow: 'text-purple-200',
    bar: 'from-violet-300 via-fuchsia-300 to-indigo-300',
    step: 'from-violet-300 to-fuchsia-400 text-violet-950',
  },
  emerald: {
    hero: 'from-[#022c22] via-emerald-900 to-teal-800 shadow-emerald-950/40 ring-emerald-950/40',
    glow: 'bg-emerald-300/25',
    eyebrow: 'text-emerald-200',
    bar: 'from-emerald-300 via-teal-300 to-cyan-300',
    step: 'from-emerald-300 to-teal-400 text-emerald-950',
  },
  amber: {
    hero: 'from-[#451a03] via-amber-900 to-orange-800 shadow-amber-950/40 ring-amber-950/40',
    glow: 'bg-amber-300/25',
    eyebrow: 'text-amber-200',
    bar: 'from-amber-300 via-orange-300 to-rose-300',
    step: 'from-amber-300 to-orange-400 text-amber-950',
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
      className={`his-hero relative mb-6 overflow-hidden rounded-[24px] bg-gradient-to-br p-5 shadow-[0_32px_70px_-24px] ring-1 sm:p-7 ${a.hero}`}
      data-premium="dot3314"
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
      <div className="relative">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden="true"
            className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-[20px] bg-gradient-to-br from-white/25 to-white/5 text-white shadow-xl shadow-black/30 ring-1 ring-inset ring-white/50 backdrop-blur sm:flex"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8 drop-shadow"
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
              className={`inline-flex max-w-full flex-wrap items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] ring-1 ring-inset ring-white/25 backdrop-blur ${a.eyebrow}`}
            >
              <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
              </span>
              {group} · Thanh toán · Base HOSP
            </p>
            <h1 className="mt-1 break-words text-[clamp(1.5rem,6vw,2.125rem)] font-extrabold leading-tight tracking-tight text-white">
              {title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/85 sm:text-[15px]">
              {description}
            </p>
          </div>
        </div>

        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Phạm vi màn hình">
          {chips.map((chip) => (
            <li
              key={chip}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[13px] font-medium text-white ring-1 ring-inset ring-white/25 backdrop-blur"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-emerald-300" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {chip}
            </li>
          ))}
        </ul>

        <ul
          className="mt-4 grid gap-3 sm:grid-cols-3"
          aria-label="Thông tin cấu hình màn hình"
        >
          {highlights.map((h) => (
            <li
              key={h.label}
              className="his-kpi group relative min-w-0 overflow-hidden rounded-2xl border-0 bg-gradient-to-br from-white/[0.16] to-white/[0.06] p-4 pt-5 text-white shadow-lg shadow-black/20 ring-1 ring-inset ring-white/25 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/15"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${a.bar}`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 -right-8 h-20 w-20 rounded-full border-[10px] border-white/10 transition duration-300 group-hover:scale-110"
              />
              <p className="relative break-words text-[22px] font-extrabold leading-snug tracking-tight tabular-nums">
                {h.value}
              </p>
              <p className="relative mt-1 text-[13px] leading-snug text-white/85">
                {h.label}
              </p>
            </li>
          ))}
        </ul>

        {flow && flow.length > 0 ? (
          <ol
            data-testid="thanh-toan-flow"
            aria-label="Quy trình thao tác trên màn hình"
            className="mt-4 grid gap-2 rounded-2xl bg-black/20 p-3 ring-1 ring-inset ring-white/15 backdrop-blur sm:grid-cols-2 sm:p-4 xl:grid-cols-4"
          >
            {flow.map((step, i) => (
              <li key={step} className="relative flex min-w-0 items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-extrabold shadow-lg shadow-black/30 ring-2 ring-white/40 ${a.step}`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 pt-1 text-[13px] font-medium leading-snug text-white/90">
                  {step}
                </span>
                {i < flow.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-4 top-9 hidden h-[calc(100%-2rem)] w-px bg-gradient-to-b from-white/40 to-transparent xl:hidden"
                  />
                ) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </header>
  );
}
