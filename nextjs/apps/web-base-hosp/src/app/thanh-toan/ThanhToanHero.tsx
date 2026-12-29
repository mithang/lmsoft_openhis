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
  { hero: string; glow: string; eyebrow: string; bar: string }
> = {
  teal: {
    hero: 'from-[#03201f] via-teal-900 to-[#0b5563] shadow-teal-950/40 ring-teal-950/40',
    glow: 'bg-teal-300/25',
    eyebrow: 'text-teal-200',
    bar: 'from-teal-300 via-cyan-300 to-emerald-300',
  },
  cyan: {
    hero: 'from-[#082f49] via-sky-900 to-cyan-800 shadow-sky-950/40 ring-sky-950/40',
    glow: 'bg-sky-300/25',
    eyebrow: 'text-sky-200',
    bar: 'from-sky-300 via-cyan-300 to-teal-300',
  },
  indigo: {
    hero: 'from-[#1e1b4b] via-indigo-900 to-violet-800 shadow-indigo-950/40 ring-indigo-950/40',
    glow: 'bg-indigo-300/25',
    eyebrow: 'text-indigo-200',
    bar: 'from-indigo-300 via-violet-300 to-cyan-300',
  },
  violet: {
    hero: 'from-[#2e1065] via-purple-900 to-fuchsia-800 shadow-purple-950/40 ring-purple-950/40',
    glow: 'bg-fuchsia-300/25',
    eyebrow: 'text-purple-200',
    bar: 'from-violet-300 via-fuchsia-300 to-indigo-300',
  },
  emerald: {
    hero: 'from-[#022c22] via-emerald-900 to-teal-800 shadow-emerald-950/40 ring-emerald-950/40',
    glow: 'bg-emerald-300/25',
    eyebrow: 'text-emerald-200',
    bar: 'from-emerald-300 via-teal-300 to-cyan-300',
  },
  amber: {
    hero: 'from-[#451a03] via-amber-900 to-orange-800 shadow-amber-950/40 ring-amber-950/40',
    glow: 'bg-amber-300/25',
    eyebrow: 'text-amber-200',
    bar: 'from-amber-300 via-orange-300 to-rose-300',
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
}: {
  title: string;
  group: string;
  description: string;
  accent: ThanhToanAccent;
  iconPaths: string[];
  highlights: ThanhToanHighlight[];
  chips: string[];
}) {
  const a = ACCENTS[accent];
  return (
    <header
      data-testid="thanh-toan-hero"
      className={`his-hero relative mb-6 overflow-hidden rounded-[24px] bg-gradient-to-br p-5 shadow-[0_28px_60px_-24px] ring-1 sm:p-7 ${a.hero}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full blur-3xl ${a.glow}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-3xl"
      />
      <div className="relative">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden="true"
            className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white shadow-lg shadow-black/25 ring-1 ring-inset ring-white/40 backdrop-blur sm:flex"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7"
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
              className={`text-[11px] font-bold uppercase tracking-[0.18em] ${a.eyebrow}`}
            >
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
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300"
              />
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
              className="his-kpi relative min-w-0 overflow-hidden rounded-2xl border-0 bg-white/10 p-4 text-white shadow-lg shadow-black/20 ring-1 ring-inset ring-white/25 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white/15"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${a.bar}`}
              />
              <p className="break-words text-xl font-extrabold leading-snug tracking-tight">
                {h.value}
              </p>
              <p className="mt-1 text-[13px] leading-snug text-white/80">
                {h.label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
