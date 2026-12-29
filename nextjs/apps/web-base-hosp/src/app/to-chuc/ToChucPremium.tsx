import type { ReactNode } from 'react';

/**
 * dot-3303 (PREMIUM Tổ chức, senior tự approve): banner đầu trang +
 * thẻ chỉ số cho nhóm màn Tổ chức, theo mẫu admin console HIS/EMR
 * hiện đại (Epic/Oracle Health: hero gradient navy→teal, thẻ kính,
 * thẻ KPI có vạch màu) + NHS/GOV.UK (chữ rõ, tương phản AA, đích
 * chạm ≥44px). Chỉ trình bày: không đổi nghiệp vụ/API/route/quyền/
 * form-binding; số trên thẻ KPI do nơi gọi truyền từ dữ liệu thật
 * đã tải (không bịa số), chip hero chỉ nêu phạm vi thật của màn.
 * h1 vẫn viết nguyên văn tại từng trang (children) để giữ hợp đồng
 * tiêu đề/menu gốc; lớp bọc chỉ nâng kiểu chữ h1 lên nền hero.
 */

export type ToChucIcon =
  | 'to-chuc'
  | 'khoa-phong'
  | 'nhan-vien'
  | 'nguoi-dung'
  | 'vai-tro'
  | 'phan-quyen'
  | 'menu'
  | 'nut'
  | 'ung-dung'
  | 'chuc-vu'
  | 'du-an'
  | 'to-hop';

/** Đường nét biểu tượng SVG (stroke, không emoji) theo từng màn. */
const ICON_PATHS: Record<ToChucIcon, string[]> = {
  // Tòa nhà cơ sở khám chữa bệnh + dấu cộng y tế.
  'to-chuc': ['M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16', 'M16 9h3a1 1 0 0 1 1 1v11', 'M2 21h20', 'M10 7v6', 'M7 10h6'],
  // Sơ đồ khoa/phòng phân nhánh.
  'khoa-phong': ['M12 3v4', 'M5 21v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4', 'M12 7v8', 'M9 3h6v4H9z', 'M3 21h18'],
  // Nhóm nhân viên.
  'nhan-vien': ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.9', 'M16 3.1a4 4 0 0 1 0 7.8'],
  // Tài khoản người dùng + thẻ.
  'nguoi-dung': ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M16 11l2 2 4-4'],
  // Vai trò: huy hiệu.
  'vai-tro': ['M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z', 'M8.5 14 7 22l5-3 5 3-1.5-8', 'M12 6l1 2 2.2.3-1.6 1.6.4 2.2-2-1-2 1 .4-2.2L8.8 8.3 11 8z'],
  // Phân quyền: khiên khóa.
  'phan-quyen': ['M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z', 'M9 12l2 2 4-4'],
  // Menu chức năng: lưới mục.
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h10', 'M18 15l3 3-3 3'],
  // Nút chức năng: nút bấm con trỏ.
  nut: ['M9 9l10 3-4 1.5L13.5 18z', 'M5 3v3', 'M3 5h3', 'M3 11H1.5'],
  // Ứng dụng: bốn ô.
  'ung-dung': ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  // Chức vụ: cặp tài liệu.
  'chuc-vu': ['M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 6V5a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v1', 'M3 13h18'],
  // Dự án / gói mẫu: hộp gói.
  'du-an': ['M21 8 12 3 3 8v8l9 5 9-5z', 'M3 8l9 5 9-5', 'M12 13v8'],
  // Tổ hợp đối chiếu: hai cột trao đổi.
  'to-hop': ['M8 3 4 7l4 4', 'M4 7h16', 'M16 21l4-4-4-4', 'M20 17H4'],
};

export function ToChucHero({
  icon,
  eyebrow = 'Quản trị tổ chức · Base HOSP',
  description,
  chips,
  children,
}: {
  icon: ToChucIcon;
  eyebrow?: string;
  description: string;
  chips: string[];
  children: ReactNode;
}) {
  return (
    <header
      data-testid="to-chuc-hero"
      className="his-hero relative mb-6 overflow-hidden shadow-lg ring-1 ring-teal-950/20 [&_h1]:text-[clamp(1.55rem,4.5vw,2.2rem)] [&_h1]:font-extrabold [&_h1]:leading-tight [&_h1]:tracking-tight [&_h1]:text-white"
    >
      {/* Lớp trang trí: quầng sáng, vòng tròn và lưới chấm kính —
          thuần thị giác, ẩn khỏi trình đọc màn hình. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-teal-300/25 blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute -right-10 top-1/2 h-44 w-44 -translate-y-1/2 rounded-full border border-white/15" />
        <div className="absolute -right-2 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1.5px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,black,transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-400 via-teal-300 to-cyan-300" />
      </div>
      <div className="relative flex flex-wrap items-start gap-4 sm:gap-5">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 shadow-inner ring-1 ring-white/30 backdrop-blur-sm sm:h-16 sm:w-16"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-8 w-8 text-teal-50"
          >
            {ICON_PATHS[icon].map((d) => (
              <path key={d} d={d} />
            ))}
          </svg>
        </span>
        <div className="min-w-0 flex-1 basis-64">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-100 ring-1 ring-white/25">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            {eyebrow}
          </p>
          <div className="mt-2.5">{children}</div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-teal-50 sm:text-[15px]">
            {description}
          </p>
          <ul className="mt-3.5 flex flex-wrap gap-2" aria-label="Phạm vi màn hình">
            {chips.map((chip) => (
              <li
                key={chip}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-teal-950/30 px-3 py-1 text-xs font-semibold text-teal-50 ring-1 ring-white/20"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-teal-300"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                {chip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}

export interface ToChucStat {
  label: string;
  value: string;
  hint: string;
  tone: 'teal' | 'navy' | 'amber' | 'cyan';
}

const STAT_TONES: Record<ToChucStat['tone'], string> = {
  teal: 'from-teal-600 to-teal-400',
  navy: 'from-[#123a52] to-teal-700',
  amber: 'from-amber-500 to-amber-300',
  cyan: 'from-cyan-600 to-teal-400',
};

/**
 * Thẻ chỉ số từ dữ liệu thật đã tải: nơi gọi chỉ render khi đã có
 * số thật (đang tải/lỗi không hiện thẻ số giả).
 */
export function ToChucStats({
  stats,
  testId,
}: {
  stats: ToChucStat[];
  testId: string;
}) {
  return (
    <ul
      data-testid={testId}
      aria-label="Chỉ số tóm tắt từ dữ liệu đang hiển thị"
      className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4"
    >
      {stats.map((stat) => (
        <li
          key={stat.label}
          className="his-kpi relative overflow-hidden pl-5"
        >
          <span
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${STAT_TONES[stat.tone]}`}
          />
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {stat.label}
          </p>
          <p className="mt-1 text-[clamp(1.4rem,3vw,1.9rem)] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
            {stat.value}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{stat.hint}</p>
        </li>
      ))}
    </ul>
  );
}
