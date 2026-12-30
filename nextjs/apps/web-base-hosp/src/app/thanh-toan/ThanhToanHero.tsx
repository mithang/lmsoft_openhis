/**
 * Mẫu 3 (S5): đầu trang thanh toán trắng nghiêm túc, một màu xanh
 * biển đậm #003087 đặc — không màu chuyển, không thẻ nhiều màu,
 * không chip sặc sỡ. Trải hết chiều ngang (w-full, không giới hạn
 * bề rộng), đệm 16–24px, bo góc nhỏ, viền mảnh.
 *
 * Chỉ trình bày: tiêu đề h1 giữ nguyên văn tên trang gốc; mô tả,
 * phạm vi, chỉ số cấu hình và quy trình truyền từ từng trang là
 * thông tin thật của cấu hình màn hình đó — không bịa số liệu
 * nghiệp vụ, không thêm nút/chức năng, không đổi API/route/quyền/
 * form-binding của lưới và biểu mẫu bên dưới. Tham số `accent` giữ
 * trong kiểu để trang gọi không đổi, nhưng mẫu 3 dùng một màu duy
 * nhất nên không còn phân biệt sắc theo màn.
 */

export type ThanhToanAccent =
  | 'teal'
  | 'cyan'
  | 'indigo'
  | 'violet'
  | 'emerald'
  | 'amber';

export interface ThanhToanHighlight {
  value: string;
  label: string;
}

export function ThanhToanHero({
  title,
  group,
  description,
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
  /** Các bước thao tác thật của màn hình, chỉ trình bày. */
  flow?: string[];
}) {
  return (
    <header
      data-testid="thanh-toan-hero"
      data-mau3="s5"
      className="mb-4 w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white p-4 sm:p-6"
    >
      <div className="flex min-w-0 items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#003087] text-white"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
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
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#003087]">
            {group} · Thanh toán · Base HOSP
          </p>
          <h1 className="mt-1 break-words text-2xl font-bold leading-tight tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            {description}
          </p>
          <ul
            className="mt-3 flex flex-wrap gap-2"
            aria-label="Phạm vi màn hình"
            data-testid="thanh-toan-chips"
          >
            {chips.map((chip) => (
              <li
                key={chip}
                className="inline-flex min-h-[32px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700"
              >
                {chip}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-200 pt-4">
        <p className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Chỉ số cấu hình
          </span>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {highlights.length} chỉ số
          </span>
        </p>
        <ul
          className="mt-3 grid w-full gap-3 sm:grid-cols-3"
          aria-label="Thông tin cấu hình màn hình"
        >
          {highlights.map((h, hi) => (
            <li
              key={h.label}
              data-testid="thanh-toan-kpi"
              className="min-w-0 rounded-lg border border-slate-200 bg-white p-4"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-6 min-w-[30px] items-center justify-center rounded bg-slate-100 px-1.5 text-[11px] font-bold tracking-wider text-[#003087] tabular-nums"
              >
                {String(hi + 1).padStart(2, '0')}
              </span>
              <p className="mt-2 break-words text-[22px] font-bold leading-snug tracking-tight text-[#003087] tabular-nums">
                {h.value}
              </p>
              <p className="mt-1.5 border-t border-slate-200 pt-1.5 text-[13px] leading-snug text-slate-600">
                {h.label}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {flow && flow.length > 0 ? (
        <ol
          data-testid="thanh-toan-flow"
          aria-label="Quy trình thao tác trên màn hình"
          className="mt-4 grid w-full gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {flow.map((step, i) => (
            <li key={step} className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#003087] text-sm font-bold text-white tabular-nums"
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 tabular-nums">
                  Bước {i + 1}
                </span>
                <span className="mt-0.5 block text-[13px] font-medium leading-snug text-slate-800">
                  {step}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </header>
  );
}
