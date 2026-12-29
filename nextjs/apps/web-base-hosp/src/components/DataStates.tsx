'use client';

import type { ReactNode } from 'react';

/**
 * dot-3035 (slice UX polish, senior tự approve — ghi tại đây vì
 * allowed-path của slice không gồm docs/; parent chép vào tài liệu
 * khi merge nếu cần):
 *
 * Nghiên cứu app tương tự trước khi thiết kế:
 * - Admin console HIS/EMR (Epic/Oracle Health): lưới dữ liệu luôn
 *   giữ ngữ cảnh (tiêu đề/bộ lọc) ở mọi trạng thái; đang tải hiện
 *   khung xương đúng hình bảng thay vì chữ trần, tránh nhảy layout.
 * - NHS/GOV.UK Design System: lỗi biểu mẫu có tóm tắt lỗi ở đầu
 *   form, mỗi mục là liên kết nhảy tới đúng ô sai, cùng nguyên văn
 *   với lỗi cạnh ô; nhãn rõ, không dựa vào màu đơn thuần.
 * - Chuẩn trạng thái empty/loading/error: rỗng thật (chưa có dữ
 *   liệu) khác rỗng do lọc (không tìm thấy) khác lỗi tải (có hướng
 *   xử lý tiếp theo) — không gộp chung một dòng chữ xám.
 *
 * Quyết định senior: primitive cục bộ của portal (không sửa gói
 * dùng chung ngoài phạm vi slice), chỉ trình bày — không đổi
 * nghiệp vụ/API/route, không nút giả (nút thử lại chỉ hiện khi nơi
 * gọi truyền onRetry thật), giữ role status/alert và testid cũ do
 * nơi gọi bọc ngoài, vùng bấm ≥44px, tiếng Việt có dấu đầy đủ.
 *
 * dot-3293 (PREMIUM REDESIGN slice E, senior tự approve): nâng cấp
 * trình bày theo mẫu admin console HIS/EMR cao cấp (Epic/Oracle
 * Health, Linear/Stripe dashboard) — skeleton shimmer đúng hình
 * bảng (đầu bảng + ô dữ liệu), empty-state có minh họa SVG và CTA
 * thật do nơi gọi truyền, error-state có biểu tượng + khung nguyên
 * văn lỗi + bước xử lý rõ. Style tự chứa trong file này (không sửa
 * globals.css), tôn trọng prefers-reduced-motion, khổ hẹp không
 * tràn ngang, vùng bấm ≥44px. Chỉ trình bày: giữ nguyên chữ ký
 * hàm, role, chữ mặc định và hành vi của dot-3035.
 */

const STATE_CSS = `
.ds-shimmer{position:relative;overflow:hidden;background:#e2e8f0}
.ds-shimmer::after{content:"";position:absolute;inset:0;transform:translateX(-100%);
background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);
animation:ds-shimmer 1.5s ease-in-out infinite}
@keyframes ds-shimmer{100%{transform:translateX(100%)}}
.ds-spin{animation:ds-spin 1s linear infinite}
@keyframes ds-spin{100%{transform:rotate(360deg)}}
.ds-fade-up{animation:ds-fade-up .45s ease-out both}
@keyframes ds-fade-up{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ds-empty-art{animation:ds-float 5s ease-in-out infinite}
@keyframes ds-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@media (prefers-reduced-motion:reduce){
.ds-shimmer::after,.ds-spin,.ds-fade-up,.ds-empty-art{animation:none!important}
.ds-shimmer::after{display:none}
}
`;

function StateStyle() {
  return <style>{STATE_CSS}</style>;
}

/** Đang tải lưới: khung xương hình bảng + nhãn đọc được. */
export function GridLoadingState({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  const rows = ['w-full', 'w-11/12', 'w-full', 'w-4/5'] as const;
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="his-state ds-fade-up min-w-0 overflow-hidden"
    >
      <StateStyle />
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F9FC] ring-1 ring-inset ring-[#E3F0F7]"
        >
          <svg viewBox="0 0 24 24" className="ds-spin h-5 w-5 text-[#0A4D73]" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">{label}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Đang lấy dữ liệu thật từ máy chủ, vui lòng chờ trong giây lát.
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="mt-4 flex w-full min-w-0 flex-col gap-2">
        <span className="his-skeleton ds-shimmer h-10 w-full rounded-lg bg-[#E3F0F7]/70" />
        {rows.map((w, i) => (
          <span key={i} className={`flex min-w-0 items-center gap-3 ${w}`}>
            <span className="his-skeleton ds-shimmer h-9 w-9 shrink-0 rounded-full" />
            <span className="his-skeleton ds-shimmer h-9 min-w-0 flex-1 rounded-lg" />
            <span className="his-skeleton ds-shimmer hidden h-9 w-24 shrink-0 rounded-lg sm:block" />
            <span className="his-skeleton ds-shimmer hidden h-9 w-16 shrink-0 rounded-lg md:block" />
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Lỗi tải lưới: nói rõ chuyện gì xảy ra + bước tiếp theo, giữ nguyên
 * văn lỗi từ máy chủ. Không tự bịa nút thử lại khi nơi gọi chưa có
 * cơ chế tải lại thật.
 */
export function GridErrorState({
  title = 'Không tải được dữ liệu',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="his-state his-state-error ds-fade-up min-w-0 overflow-hidden">
      <StateStyle />
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 ring-1 ring-inset ring-red-200"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-red-700" fill="none" aria-hidden="true">
            <path
              d="M12 3 2.5 20h19L12 3Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M12 9.5v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="17.2" r="1.15" fill="currentColor" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-red-900">{title}</p>
          <p className="mt-2 max-w-prose break-words rounded-lg border border-red-200 bg-white/80 px-3 py-2 text-sm text-red-800">
            {description}
          </p>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-slate-700">
            Dữ liệu chưa hiển thị được — đây là lỗi tải, không phải danh sách trống. Kiểm tra kết
            nối rồi {onRetry ? 'bấm Thử lại' : 'tải lại trang'}; nếu vẫn lỗi, báo quản trị hệ
            thống kèm nội dung lỗi ở trên.
          </p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-red-700 to-red-800 px-5 text-sm font-semibold text-white shadow-sm transition hover:from-red-800 hover:to-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 active:translate-y-px"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Thử lại
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Minh họa SVG trạng thái rỗng: hồ sơ + dấu cộng y tế, thuần trang trí. */
function EmptyIllustration() {
  return (
    <svg
      viewBox="0 0 160 120"
      className="ds-empty-art h-28 w-auto max-w-full"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ds-empty-folder" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E3F0F7" />
          <stop offset="100%" stopColor="#C7DFEE" />
        </linearGradient>
        <linearGradient id="ds-empty-badge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0A4D73" />
          <stop offset="100%" stopColor="#073B5C" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="106" rx="46" ry="7" fill="#0A4D73" opacity="0.12" />
      <circle cx="30" cy="26" r="4" fill="#9CC6DE" opacity="0.7" />
      <circle cx="132" cy="20" r="3" fill="#9CC6DE" opacity="0.6" />
      <circle cx="140" cy="52" r="5" fill="#E3F0F7" />
      <path
        d="M28 42a8 8 0 0 1 8-8h26l10 12h52a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V42Z"
        fill="url(#ds-empty-folder)"
        stroke="#0A4D73"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <path
        d="M28 58h104l-8 36a8 8 0 0 1-8 6H44a8 8 0 0 1-8-6l-8-36Z"
        fill="#ffffff"
        opacity="0.65"
      />
      <rect x="52" y="70" width="40" height="6" rx="3" fill="#C7DFEE" />
      <rect x="52" y="82" width="28" height="6" rx="3" fill="#E3F0F7" />
      <circle cx="112" cy="82" r="17" fill="url(#ds-empty-badge)" />
      <path d="M112 73v18M103 82h18" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Rỗng thật / không tìm thấy: tiêu đề + giải thích + hành động kế tiếp (nếu có thật). */
export function GridEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="his-state his-state-empty ds-fade-up min-w-0 overflow-hidden border-dashed px-4 py-8 text-center sm:px-8"
    >
      <StateStyle />
      <div aria-hidden="true" className="flex justify-center">
        <EmptyIllustration />
      </div>
      <p className="mx-auto mt-4 max-w-prose break-words text-base font-semibold text-slate-800">
        {title}
      </p>
      {description ? (
        <div className="mx-auto mt-1.5 max-w-prose break-words text-sm leading-relaxed text-slate-600">
          {description}
        </div>
      ) : null}
      {action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 [&_a]:min-h-[48px] [&_button]:min-h-[48px]">
          {action}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Tóm tắt lỗi biểu mẫu (mẫu NHS/GOV.UK): đặt ở đầu form sau khi gửi,
 * mỗi mục liên kết tới đúng ô sai và giữ nguyên văn lỗi cạnh ô.
 * Chỉ hiện khi có lỗi thật; không thay thế lỗi inline.
 */
export function FormErrorSummary({
  title = 'Có lỗi cần sửa',
  errors,
}: {
  title?: string;
  errors: { fieldId: string; message: string }[];
}) {
  if (errors.length === 0) return null;
  return (
    <div role="alert" className="his-error-summary ds-fade-up min-w-0 rounded-xl shadow-sm">
      <StateStyle />
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-700 text-white"
        >
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
            <path d="M12 5v9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="12" cy="18" r="1.4" fill="currentColor" />
          </svg>
        </span>
        <p className="min-w-0 text-sm font-semibold text-red-900">
          {title}
          <span className="font-normal text-red-800"> ({errors.length} mục)</span>
        </p>
      </div>
      <ul className="mt-1 list-disc pl-12 pr-2 text-sm text-red-800">
        {errors.map((e) => (
          <li key={e.fieldId} className="min-w-0">
            <a
              href={`#${e.fieldId}`}
              className="inline-flex min-h-[44px] max-w-full items-center break-words font-medium underline underline-offset-2 hover:text-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              onClick={(ev) => {
                ev.preventDefault();
                document.getElementById(e.fieldId)?.focus();
              }}
            >
              {e.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
