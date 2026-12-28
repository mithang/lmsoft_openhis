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
 */

/** Đang tải lưới: khung xương hình bảng + nhãn đọc được. */
export function GridLoadingState({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="his-state">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <div aria-hidden="true" className="mt-3 flex w-full flex-col gap-2">
        <span className="his-skeleton h-9 w-full" />
        <span className="his-skeleton h-9 w-11/12" />
        <span className="his-skeleton h-9 w-full" />
        <span className="his-skeleton h-9 w-4/5" />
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
    <div role="alert" className="his-state his-state-error">
      <p className="text-sm font-semibold text-red-800">{title}</p>
      <p className="mt-1 max-w-prose text-sm text-red-800">{description}</p>
      <p className="mt-2 max-w-prose text-sm text-slate-700">
        Dữ liệu chưa hiển thị được — đây là lỗi tải, không phải danh sách trống. Kiểm tra kết nối
        rồi {onRetry ? 'bấm Thử lại' : 'tải lại trang'}; nếu vẫn lỗi, báo quản trị hệ thống kèm
        nội dung lỗi ở trên.
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-red-300 bg-white px-4 text-sm font-medium text-red-800 hover:bg-red-50"
        >
          Thử lại
        </button>
      ) : null}
    </div>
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
    <div role="status" className="his-state his-state-empty">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {description ? (
        <div className="mt-1 max-w-prose text-sm text-slate-600">{description}</div>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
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
    <div role="alert" className="his-error-summary">
      <p className="text-sm font-semibold text-red-800">{title}</p>
      <ul className="mt-1 list-disc pl-5 text-sm text-red-800">
        {errors.map((e) => (
          <li key={e.fieldId}>
            <a
              href={`#${e.fieldId}`}
              className="inline-flex min-h-[44px] items-center font-medium underline underline-offset-2 hover:text-red-900"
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
