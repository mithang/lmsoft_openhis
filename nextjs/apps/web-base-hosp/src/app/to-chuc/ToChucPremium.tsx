import type { ReactNode } from 'react';
// dot-3318 premium đợt 5: CSS phạm vi riêng nhóm Tổ chức (.tc5-*),
// không sửa globals.css, không rò sang nhóm màn khác.
import './to-chuc-premium.css';

/**
 * dot-3303 + dot-3312 đợt 4 + dot-3318 đợt 5 (PREMIUM Tổ chức, senior tự approve):
 * đợt 5 đào sâu thị giác bằng CSS phạm vi riêng to-chuc-premium.css
 * (hero nhiều lớp/vệt sáng, KPI vạch gradient, badge chấm nhịp,
 * trạng thái biểu tượng gradient + quay khi tải, toolbar kính,
 * bảng zebra đậm/đầu dính, form tile, cây đường dẫn cấp, chi tiết
 * tile, điện thoại thẻ dòng) — chỉ trình bày như các đợt trước.
 * Banner đầu trang +
 * thẻ chỉ số cho nhóm màn Tổ chức, theo mẫu admin console HIS/EMR
 * hiện đại (Epic/Oracle Health: hero gradient navy→xanh biển, thẻ kính,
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
      className="his-hero tc5-hero relative mb-6 overflow-hidden rounded-3xl shadow-xl ring-1 ring-[#04263B]/25 [&_h1]:text-[clamp(1.55rem,4.5vw,2.2rem)] [&_h1]:font-extrabold [&_h1]:leading-tight [&_h1]:tracking-tight [&_h1]:text-white"
    >
      {/* Lớp trang trí: quầng sáng, vòng tròn và lưới chấm kính —
          thuần thị giác, ẩn khỏi trình đọc màn hình. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#9CC6DE]/25 blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-[#5FA8CF]/20 blur-3xl" />
        <div className="absolute -right-10 top-1/2 h-44 w-44 -translate-y-1/2 rounded-full border border-white/15" />
        <div className="absolute -right-2 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full border border-white/10" />
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1.5px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,black,transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#1283C3] via-[#5FA8CF] to-[#9CC6DE]" />
        {/* dot-3312: vệt sáng chéo + lưới ô mờ + vạch nhấn trái —
            lớp sâu thị giác, không che chữ (pointer-events-none). */}
        <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_55%,rgba(255,255,255,0.10)_72%,transparent_88%)]" />
        <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-[#9CC6DE] via-[#5FA8CF] to-[#1283C3]" />
        <div className="absolute -left-16 -top-20 h-44 w-44 rounded-full border border-white/10" />
        <div className="absolute bottom-4 right-6 hidden gap-1.5 sm:flex">
          <span className="h-1.5 w-8 rounded-full bg-white/25" />
          <span className="h-1.5 w-5 rounded-full bg-[#9CC6DE]/70" />
          <span className="h-1.5 w-3 rounded-full bg-[#9CC6DE]/70" />
        </div>
      </div>
      <div className="relative flex flex-wrap items-start gap-4 sm:gap-5">
        <span
          aria-hidden="true"
          className="tc5-hero-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white/25 to-white/5 shadow-lg ring-1 ring-white/40 backdrop-blur-md sm:h-16 sm:w-16"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-8 w-8 text-[#F4F9FC]"
          >
            {ICON_PATHS[icon].map((d) => (
              <path key={d} d={d} />
            ))}
          </svg>
        </span>
        <div className="min-w-0 flex-1 basis-64">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E3F0F7] ring-1 ring-white/25">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#9CC6DE]" />
            {eyebrow}
          </p>
          <div className="mt-2.5">{children}</div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F4F9FC] sm:text-[15px]">
            {description}
          </p>
          <ul className="mt-3.5 flex flex-wrap gap-2" aria-label="Phạm vi màn hình">
            {chips.map((chip) => (
              <li
                key={chip}
                className="tc5-hero-chip inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#04263B]/30 px-3 py-1 text-xs font-semibold text-[#F4F9FC] ring-1 ring-white/20"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-[#9CC6DE]"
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
  tone: 'ocean' | 'navy' | 'slate' | 'accent';
  /** dot-3312: biểu tượng màn hình cho thẻ chỉ số (trang trí). */
  icon?: ToChucIcon;
}

const STAT_TONES: Record<ToChucStat['tone'], string> = {
  ocean: 'from-[#0A4D73] to-[#0A5C8C]',
  navy: 'from-[#04263B] to-[#073B5C]',
  slate: 'from-slate-700 to-slate-600',
  accent: 'from-[#0A5C8C] to-[#1283C3]',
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
          className="his-kpi tc5-kpi group relative overflow-hidden bg-gradient-to-b from-white to-[#F4F9FC]/60 pl-5 shadow-md ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transform-none"
        >
          <span
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${STAT_TONES[stat.tone]}`}
          />
          {stat.icon ? (
            <span
              aria-hidden="true"
              className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${STAT_TONES[stat.tone]} text-white shadow-sm`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                {ICON_PATHS[stat.icon].map((d) => (
                  <path key={d} d={d} />
                ))}
              </svg>
            </span>
          ) : null}
          <p className="pr-10 text-xs font-bold uppercase tracking-wide text-slate-500">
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

/**
 * dot-3312 đợt 4: badge trạng thái/hiệu lực dùng chung (chấm + chữ,
 * không dựa màu đơn thuần, tương phản AA trên nền tint) và khung
 * trạng thái rỗng/lỗi/đang tải có biểu tượng. Chỉ trình bày: chữ
 * do nơi gọi truyền nguyên văn từ dữ liệu thật, không bịa trạng thái.
 */
export function ToChucBadge({
  tone,
  children,
}: {
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  children: ReactNode;
}) {
  return (
    <span
      className={`his-badge tc5-badge his-badge-${tone} inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1`}
    >
      <span aria-hidden="true" className="his-badge-dot" />
      <span className="min-w-0 overflow-hidden text-ellipsis">{children}</span>
    </span>
  );
}

const STATE_ICONS: Record<'empty' | 'error' | 'loading', string[]> = {
  empty: ['M21 8 12 3 3 8v8l9 5 9-5z', 'M3 8l9 5 9-5', 'M12 13v8'],
  error: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z'],
  loading: ['M21 12a9 9 0 1 1-2.6-6.4', 'M21 3v6h-6'],
};

export function ToChucState({
  kind,
  role,
  children,
}: {
  kind: 'empty' | 'error' | 'loading';
  role?: 'status' | 'alert';
  children: ReactNode;
}) {
  const tone =
    kind === 'error'
      ? 'border-red-200 bg-gradient-to-b from-red-50 to-white text-red-900 [&_svg]:text-red-700'
      : kind === 'loading'
        ? 'border-[#C7DFEE] bg-gradient-to-b from-[#F4F9FC] to-white text-[#04263B] [&_svg]:text-[#0A4D73]'
        : 'border-slate-200 bg-gradient-to-b from-slate-50 to-white text-slate-700 [&_svg]:text-slate-500';
  return (
    <p
      role={role}
      className={`his-state tc5-state tc5-state-${kind} flex items-start gap-3 rounded-2xl border border-l-4 p-4 text-sm font-medium leading-relaxed shadow-sm ${kind === 'error' ? 'border-l-red-600' : 'border-l-[#0A5C8C]'} ${tone}`}
    >
      <span
        aria-hidden="true"
        className="tc5-state-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-white/40"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          {STATE_ICONS[kind].map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      </span>
      <span className="min-w-0 pt-2">{children}</span>
    </p>
  );
}
