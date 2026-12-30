import type { ReactNode } from 'react';

/**
 * Mẫu 3 (S4): trắng nghiêm túc, xanh biển đậm một màu phẳng,
 * toàn màn hình — bỏ max-width/gom giữa, bảng trải hết ngang,
 * padding 16-24px. Chỉ trình bày, giữ nghiệp vụ/API/testid.
 * dot-3309 + dot-3313 (PREMIUM dữ liệu cơ bản đợt 4, senior tự
 * approve theo mẫu trang chủ đã merge): khung trình bày dùng chung
 * cho 18 màn dữ liệu cơ bản (thuốc, chẩn đoán, vật tư, thu phí,
 * danh mục dùng chung…) và các trang chi tiết/trang con cùng khu.
 * dot-3309 đã có hero phẳng một màu + badge nhóm + thẻ tóm tắt kính mờ
 * (chỉ trình bày phạm vi/nguồn/thao tác suy từ chính màn hình,
 * KHÔNG bịa số liệu). dot-3313 nâng sâu phần còn phẳng:
 * - hero: icon SVG riêng theo nhóm (thuốc/chẩn đoán/vật tư/thu
 *   phí/khoa dược/kháng sinh…) trong chip kính + watermark lớn mờ,
 *   họa tiết chấm + quầng sáng + đường nhịp trang trí, thẻ tóm tắt
 *   có icon SVG, vạch phẳng một màu trên đầu thẻ và hiệu ứng nâng nhẹ;
 * - thẻ mục: eyebrow thành pill, chip icon phẳng một màu, và lớp trình
 *   bày scoped cho nội dung bên trong (tra cứu/quản trị của
 *   BaseCrudClient/CatalogClient/client trong khu): toolbar lọc/
 *   tìm kiếm thành panel kính phẳng một màu, bảng header đậm xanh biển chữ
 *   trắng bo góc, zebra + hover hàng, ô nhập/chọn bo góc đổ bóng
 *   focus ring, nút bo góc, dialog bo góc lớn đổ bóng sâu, cảnh
 *   báo/trạng thái bo góc, pill đếm đậm. Chỉ selector hậu duệ trong
 *   thẻ mục này — không chạm globals.css/Shell/component dùng chung.
 * dot-3319 (PREMIUM đợt 5): hero thêm vạch sáng đầu + ô icon kính
 * lớn cạnh tiêu đề, thẻ KPI đánh số mờ/icon phẳng một màu/đổ bóng khi
 * rê; thẻ mục vạch phẳng một màu + icon lớn vòng nhẫn; scoped sâu hơn:
 * nhãn toolbar chữ hoa, ô nhập cao kính, header bảng dính bóng
 * trong, hàng hover vạch trái, cột đầu đậm, chip mã/badge phân
 * loại đổ bóng chấm màu, chi tiết his-detail-* thành thẻ lưới,
 * trạng thái trống/lỗi/đang tải khung phẳng một màu + icon lớn, phân
 * trang pill, mobile toolbar xếp dọc nút đủ rộng.
 * Chỉ trình bày: không đổi nghiệp vụ, API, route, quyền,
 * form-binding hay config của BaseCrudClient/CatalogClient; giữ
 * nguyên h1, mô tả, id/testid/aria và liên kết cũ. Chữ trắng/xanh biển 50
 * trên nền hero/header đậm đạt AA; mobile min-w-0, bảng cuộn ngang
 * trong khung như cũ, không tràn trang.
 */

export interface DuLieuHighlight {
  label: string;
  value: string;
}

export type DuLieuIconName =
  | 'thuoc'
  | 'chan-doan'
  | 'vat-tu'
  | 'thu-phi'
  | 'danh-muc'
  | 'to-chuc'
  | 'quoc-te'
  | 'bao-hiem'
  | 'khoa-duoc'
  | 'khang-sinh';

const ICON_PATHS: Record<DuLieuIconName, ReactNode> = {
  // Viên nang thuốc.
  thuoc: (
    <>
      <path d="m10.5 20.5-7-7a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 1 1-7 7Z" />
      <path d="m8.5 8.5 7 7" />
    </>
  ),
  // Bảng kẹp + đường nhịp chẩn đoán.
  'chan-doan': (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="M8 13h2.5l1.5-3 2 5 1.5-2H17" />
    </>
  ),
  // Hộp vật tư.
  'vat-tu': (
    <>
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
      <path d="m3 8 9 5 9-5" />
      <path d="M12 13v8" />
    </>
  ),
  // Thẻ giá thu phí.
  'thu-phi': (
    <>
      <path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2c0 .5.2 1 .6 1.4l8.7 8.7a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8l-8.7-8.7Z" />
      <circle cx="7.5" cy="7.5" r="1.3" />
    </>
  ),
  // Lớp danh mục.
  'danh-muc': (
    <>
      <path d="m12 2.5 9 4.7-9 4.7-9-4.7 9-4.7Z" />
      <path d="m3.6 12.2 8.4 4.4 8.4-4.4" />
      <path d="m3.6 16.7 8.4 4.4 8.4-4.4" />
    </>
  ),
  // Tòa nhà tổ chức/nhà cung cấp.
  'to-chuc': (
    <>
      <path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V21" />
      <path d="M15 9.5h3.5A1.5 1.5 0 0 1 20 11v10" />
      <path d="M3 21h18" />
      <path d="M8.5 7h.01M11.5 7h.01M8.5 10.5h.01M11.5 10.5h.01M8.5 14h.01M11.5 14h.01" />
    </>
  ),
  // Quả địa cầu quốc tịch/dân tộc.
  'quoc-te': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18 13.5 13.5 0 0 1 0-18Z" />
    </>
  ),
  // Khiên bảo hiểm y tế.
  'bao-hiem': (
    <>
      <path d="M12 22s8-3.6 8-10V5.2L12 2 4 5.2V12c0 6.4 8 10 8 10Z" />
      <path d="m8.8 11.6 2.2 2.2 4.2-4.3" />
    </>
  ),
  // Bình thí nghiệm khoa dược.
  'khoa-duoc': (
    <>
      <path d="M10 2.5v5.7L4.6 18.1A2 2 0 0 0 6.4 21h11.2a2 2 0 0 0 1.8-2.9L14 8.2V2.5" />
      <path d="M8.5 2.5h7" />
      <path d="M7.2 15h9.6" />
    </>
  ),
  // Vi khuẩn kháng sinh.
  'khang-sinh': (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
};

export function DuLieuIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: DuLieuIconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/** Icon thẻ tóm tắt theo vị trí: phạm vi / nguồn dữ liệu / thao tác. */
const HIGHLIGHT_ICONS: ReactNode[] = [
  // Phạm vi: vòng tròn đích.
  <>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.1" />
  </>,
  // Nguồn dữ liệu: cơ sở dữ liệu.
  <>
    <ellipse cx="12" cy="5.2" rx="8" ry="3" />
    <path d="M4 5.2v13.6c0 1.7 3.6 3 8 3s8-1.3 8-3V5.2" />
    <path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
  </>,
  // Thao tác: thanh trượt điều chỉnh.
  <>
    <path d="M4 7h9M17.5 7H20M4 17h3.5M12 17h8" />
    <circle cx="15.2" cy="7" r="2.3" />
    <circle cx="9.7" cy="17" r="2.3" />
  </>,
];

export function DuLieuHero({
  badge,
  title,
  highlights,
  icon = 'danh-muc',
  children,
}: {
  badge: string;
  title: string;
  highlights: DuLieuHighlight[];
  icon?: DuLieuIconName;
  children?: ReactNode;
}) {
  // Mẫu 3 (S4): trắng nghiêm túc, xanh biển đậm #003087 một màu phẳng,
  // trải hết ngang (không max-width/gom giữa), padding 16-24px.
  // [background-image:none] tắt nền his-hero toàn cục trong phạm vi này.
  return (
    <header className="his-hero relative mb-4 w-full rounded-lg border border-[#D7E6EF] border-l-4 border-l-[#003087] bg-white p-4 text-slate-900 shadow-none [background-image:none] sm:p-6">
      <p className="inline-flex max-w-full flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#003087]">
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#003087] text-white"
        >
          <DuLieuIcon name={icon} className="h-4 w-4" />
        </span>
        {badge}
      </p>
      <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#003087] sm:text-3xl">
        {title}
      </h1>
      {children ? (
        <div className="mt-2 w-full text-sm leading-relaxed text-slate-700 sm:text-[15px]">
          {children}
        </div>
      ) : null}
      {/* Tóm tắt phạm vi/nguồn/thao tác của chính màn hình, không bịa số. */}
      <dl className="mt-4 grid w-full grid-cols-1 gap-3 border-t border-[#D7E6EF] pt-4 sm:grid-cols-3">
        {highlights.map((item, index) => (
          <div key={item.label} className="min-w-0 rounded-md border border-[#D7E6EF] bg-white px-4 py-3">
            <span aria-hidden="true" className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-[#003087] text-white">
              <svg focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                {HIGHLIGHT_ICONS[index % HIGHLIGHT_ICONS.length]}
              </svg>
            </span>
            <dt className="block break-words text-xs font-medium leading-snug text-slate-600">{item.label}</dt>
            <dd className="break-words text-base font-bold leading-snug tracking-tight text-[#003087]">{item.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

/**
 * Lớp trình bày scoped cho nội dung tra cứu/quản trị bên trong thẻ
 * mục: chỉ hậu duệ của thẻ này, không đổi markup/id/testid/aria của
 * component nghiệp vụ. Toolbar kính, header bảng đậm, zebra/hover,
 * form bo góc focus ring, dialog/trạng thái/pill đếm premium.
 */
const SECTION_BODY_CLS = [
  'w-full min-w-0',
  // Mẫu 3: bảng/khung bảng trải hết ngang trong thẻ mục.
  '[&_table]:w-full [&_.bh-table-wrap]:w-full [&_.bh-toolbar]:w-full',
  '[&>section]:mt-0',
  // Toolbar lọc/tìm kiếm: panel kính phẳng một màu.
  '[&_.bh-toolbar]:rounded-2xl [&_.bh-toolbar]:border [&_.bh-toolbar]:border-[#E3F0F7] [&_.bh-toolbar]:bg-white [&_.bh-toolbar]:p-3.5 [&_.bh-toolbar]:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_14px_30px_-22px_rgba(0,48,135,0.55)] [&_.bh-toolbar]:p-4',
  // Khung bảng + header đậm + zebra/hover.
  '[&_.bh-table-wrap]:rounded-2xl [&_.bh-table-wrap]:shadow-[0_18px_40px_-28px_rgba(0,33,92,0.55)] [&_.bh-table-wrap]:ring-1 [&_.bh-table-wrap]:ring-[#00215C]/10',
  '[&_thead_th]:bg-[#003087] [&_thead_th]:text-[#F4F9FC] [&_thead_th]:shadow-[inset_0_-1px_0_rgba(199,223,238,0.35)] bg-[#003087]',
  '[&_thead_th:first-child]:rounded-tl-2xl [&_thead_th:last-child]:rounded-tr-2xl',
  '[&_tbody_tr]:transition-colors [&_tbody_tr:nth-child(even)]:bg-[#F4F9FC]/60 [&_tbody_tr:hover]:bg-[#F4F9FC]/90',
  // Form/dialog/nút: bo góc, đổ bóng nhẹ, focus ring rõ (AA).
  '[&_input]:rounded-xl [&_input]:shadow-sm [&_select]:rounded-xl [&_select]:shadow-sm [&_textarea]:rounded-xl [&_textarea]:shadow-sm',
  '[&_input:focus-visible]:outline-none [&_input:focus-visible]:ring-2 [&_input:focus-visible]:ring-[#003087] [&_select:focus-visible]:outline-none [&_select:focus-visible]:ring-2 [&_select:focus-visible]:ring-[#003087] [&_textarea:focus-visible]:outline-none [&_textarea:focus-visible]:ring-2 [&_textarea:focus-visible]:ring-[#003087]',
  '[&_button]:rounded-xl [&_button]:shadow-sm [&_button]:transition [&_button:focus-visible]:outline-none [&_button:focus-visible]:ring-2 [&_button:focus-visible]:ring-[#003087] [&_button:focus-visible]:ring-offset-1',
  "[&_[role='dialog']]:rounded-[24px] [&_[role='dialog']]:shadow-[0_36px_80px_-32px_rgba(0,33,92,0.65)] [&_dialog]:rounded-[24px] [&_dialog]:shadow-[0_36px_80px_-32px_rgba(0,33,92,0.65)]",
  // Trạng thái lỗi/thông báo + pill đếm.
  "[&_[role='alert']]:rounded-2xl [&_[role='alert']]:shadow-sm",
  '[&_.bh-count-pill]:bg-[#003087] [&_.bh-count-pill]:font-bold [&_.bh-count-pill]:text-[#F4F9FC] [&_.bh-count-pill]:shadow-sm [&_.bh-count-pill]:ring-1 [&_.bh-count-pill]:ring-[#00215C]/30',
  '[&_.bh-panel]:rounded-[20px] [&_.bh-panel]:shadow-[0_20px_44px_-30px_rgba(0,33,92,0.6)] [&_.bh-panel]:ring-1 [&_.bh-panel]:ring-[#00215C]/5',
  // dot-3319 đợt 5 — toolbar: nhãn chữ hoa, ô nhập kính cao, nút chính phẳng một màu.
  '[&_.bh-toolbar_label]:text-[11px] [&_.bh-toolbar_label]:font-bold [&_.bh-toolbar_label]:uppercase [&_.bh-toolbar_label]:tracking-[0.12em] [&_.bh-toolbar_label]:text-[#00215C]',
  '[&_.bh-toolbar_input]:min-h-[46px] [&_.bh-toolbar_input]:bg-white/95 [&_.bh-toolbar_input]:px-4 [&_.bh-toolbar_select]:min-h-[46px] [&_.bh-toolbar_select]:bg-white/95',
  '[&_.bh-toolbar_button]:min-h-[46px] [&_.bh-toolbar_button]:px-5 [&_.bh-toolbar_button]:font-bold',
  // Bảng: header cao chữ hoa, cột đầu đậm, hover vạch trái, caption, link pill.
  '[&_thead_th]:px-4 [&_thead_th]:py-3.5 [&_thead_th]:text-[11px] [&_thead_th]:font-extrabold [&_thead_th]:uppercase [&_thead_th]:tracking-[0.1em]',
  '[&_tbody_td]:px-4 [&_tbody_td]:py-3 [&_tbody_td:first-child]:font-semibold [&_tbody_td:first-child]:text-slate-900',
  '[&_tbody_tr:hover]:shadow-[inset_4px_0_0_#003087] [&_tbody_tr]:border-b [&_tbody_tr]:border-[#00215C]/5',
  '[&_caption]:px-4 [&_caption]:py-3 [&_caption]:text-left [&_caption]:text-sm [&_caption]:font-bold [&_caption]:text-[#00215C]',
  '[&_tbody_a]:inline-flex [&_tbody_a]:min-h-[36px] [&_tbody_a]:items-center [&_tbody_a]:rounded-full [&_tbody_a]:bg-[#F4F9FC] [&_tbody_a]:px-3 [&_tbody_a]:font-semibold [&_tbody_a]:text-[#00215C] [&_tbody_a]:ring-1 [&_tbody_a]:ring-inset [&_tbody_a]:ring-[#C7DFEE] [&_tbody_a:hover]:bg-[#E3F0F7]',
  '[&_a:focus-visible]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-[#003087] [&_a:focus-visible]:ring-offset-1',
  // Badge phân loại + chip mã: đổ bóng, chấm màu, mono đậm.
  '[&_.his-badge]:shadow-sm [&_.his-badge]:ring-1 [&_.his-badge]:ring-inset [&_.his-badge]:ring-slate-900/10 [&_.his-badge]:font-bold',
  '[&_.his-code-chip]:bg-white [&_.his-code-chip]:font-bold [&_.his-code-chip]:text-[#00215C] [&_.his-code-chip]:shadow-sm [&_.his-code-chip]:ring-1 [&_.his-code-chip]:ring-inset [&_.his-code-chip]:ring-[#C7DFEE] bg-white',
  // Chi tiết premium: thẻ lưới, nhãn chữ hoa, giá trị đậm, ghi chú vạch trái.
  '[&_.his-detail-card]:rounded-[20px] [&_.his-detail-card]:border [&_.his-detail-card]:border-[#E3F0F7] [&_.his-detail-card]:bg-white [&_.his-detail-card]:p-5 [&_.his-detail-card]:shadow-[0_20px_44px_-30px_rgba(0,33,92,0.6)] bg-white',
  '[&_.his-detail-title]:text-base [&_.his-detail-title]:font-extrabold [&_.his-detail-title]:tracking-tight [&_.his-detail-title]:text-[#00215C]',
  '[&_.his-detail-grid]:gap-3 [&_.his-detail-item]:rounded-2xl [&_.his-detail-item]:bg-white/90 [&_.his-detail-item]:px-4 [&_.his-detail-item]:py-3 [&_.his-detail-item]:shadow-sm [&_.his-detail-item]:ring-1 [&_.his-detail-item]:ring-inset [&_.his-detail-item]:ring-[#E3F0F7]',
  '[&_.his-detail-note]:rounded-r-2xl [&_.his-detail-note]:border-l-4 [&_.his-detail-note]:border-l-[#003087] [&_.his-detail-note]:bg-[#F4F9FC]/80 [&_.his-detail-note]:px-4 [&_.his-detail-note]:py-3',
  '[&_.his-back-link]:inline-flex [&_.his-back-link]:min-h-[44px] [&_.his-back-link]:items-center [&_.his-back-link]:rounded-full [&_.his-back-link]:bg-white [&_.his-back-link]:px-4 [&_.his-back-link]:font-semibold [&_.his-back-link]:shadow-sm [&_.his-back-link]:ring-1 [&_.his-back-link]:ring-[#C7DFEE]',
  // Trạng thái trống/lỗi/đang tải: khung phẳng một màu, icon/art lớn có bóng.
  '[&_.his-state]:rounded-[24px] [&_.his-state]:border [&_.his-state]:border-[#E3F0F7] [&_.his-state]:bg-white [&_.his-state]:shadow-[0_24px_48px_-34px_rgba(0,33,92,0.65)] bg-white',
  '[&_.his-state-empty]:border-2 [&_.his-state-empty]:border-dashed [&_.his-state-empty]:border-[#C7DFEE]',
  '[&_.his-state-error]:border-red-200 [&_.his-state-error]:from-red-50/90 [&_.his-state-error]:to-white',
  '[&_.ds-empty-art]:drop-shadow-[0_18px_24px_rgba(0,48,135,0.25)] [&_.his-state-icon]:shadow-[0_14px_28px_-14px_rgba(0,48,135,0.7)]',
  '[&_.his-skeleton]:rounded-xl [&_.his-skeleton]:shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]',
  "[&_[role='status']]:font-medium",
  // Phân trang pill + pill đếm phẳng một màu có bóng.
  '[&_.bh-pagination_button]:min-h-[44px] [&_.bh-pagination_button]:rounded-full [&_.bh-pagination_button]:bg-white [&_.bh-pagination_button]:px-4 [&_.bh-pagination_button]:font-semibold [&_.bh-pagination_button]:ring-1 [&_.bh-pagination_button]:ring-[#C7DFEE] [&_.bh-pagination_button:hover]:bg-[#F4F9FC]',
  '[&_.his-pagination-summary]:rounded-full [&_.his-pagination-summary]:bg-[#F4F9FC] [&_.his-pagination-summary]:px-3 [&_.his-pagination-summary]:py-1.5 [&_.his-pagination-summary]:font-semibold [&_.his-pagination-summary]:text-[#00215C] [&_.his-pagination-summary]:ring-1 [&_.his-pagination-summary]:ring-inset [&_.his-pagination-summary]:ring-[#E3F0F7]',
  '[&_.bh-count-pill]:bg-[#003087] [&_.bh-count-pill]:px-4 [&_.bh-count-pill]:py-2 [&_.bh-count-pill]:shadow-[0_14px_28px_-16px_rgba(0,33,92,0.8)] bg-[#003087]',
  // Form sâu: nhãn, checkbox, disabled, dialog đầu phẳng một màu qua bóng/viền.
  '[&_label]:font-semibold [&_input[type=checkbox]]:accent-[#003087] [&_button:disabled]:opacity-50 [&_input:disabled]:bg-slate-100',
  "[&_[role='dialog']]:border [&_[role='dialog']]:border-[#E3F0F7] [&_[role='dialog']]:ring-1 [&_[role='dialog']]:ring-[#00215C]/10",
  // Mobile: toolbar xếp dọc đủ rộng, bảng cuộn trong khung, dialog sát mép.
  '[&_.bh-toolbar]:max-sm:flex-col [&_.bh-toolbar]:max-sm:items-stretch [&_.bh-toolbar>*]:max-sm:w-full [&_.bh-toolbar_button]:max-sm:w-full',
  '[&_.bh-table-wrap]:max-w-full [&_.bh-table-wrap]:overflow-x-auto [&_.bh-count-pill]:max-w-full',
  "[&_[role='dialog']]:max-sm:m-2 [&_[role='dialog']]:max-sm:max-w-[calc(100vw-1rem)]",
].join(' ');

export function DuLieuSection({
  eyebrow,
  title,
  description,
  icon = 'danh-muc',
  children,
}: {
  eyebrow: string;
  title?: string;
  description?: string;
  icon?: DuLieuIconName;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title ?? eyebrow}
      className="his-surface relative mt-4 w-full overflow-hidden rounded-lg border border-[#D7E6EF] bg-white p-4 shadow-none sm:p-6"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-[#003087]"
      />
      <div className="mb-4 flex min-w-0 items-start gap-3 border-b border-[#D7E6EF] pb-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#003087] text-white"
        >
          <DuLieuIcon name={icon} className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-[#F4F9FC] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#003087] ring-1 ring-inset ring-[#E3F0F7]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#003087]"
            />
            {eyebrow}
          </p>
          {title ? (
            <h2 className="mt-2 break-words text-xl font-extrabold tracking-tight text-slate-900">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {/* Thẻ quản trị/tra cứu bên trong tự có mt-4/mt-6; bỏ để không
          cộng dồn khoảng trắng với đầu thẻ his-surface. */}
      <div className={SECTION_BODY_CLS}>{children}</div>
    </section>
  );
}

export function DuLieuAmberNote({
  testId,
  children,
}: {
  testId?: string;
  children: ReactNode;
}) {
  return (
    <p
      className="mt-4 flex w-full items-start gap-3 rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 px-4 py-3.5 text-sm leading-relaxed text-amber-900"
      data-testid={testId}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white shadow-sm ring-1 ring-amber-700/30 bg-amber-700"
      >
        <svg
          focusable="false"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
        >
          <path d="M12 3.5 2.8 20h18.4L12 3.5Z" />
          <path d="M12 10v4.5" />
          <path d="M12 17.4h.01" />
        </svg>
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}
