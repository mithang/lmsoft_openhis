'use client';

import type { ReactNode } from 'react';
import { GridEmptyState, GridLoadingState } from './DataStates';

/**
 * dot-3300 (PREMIUM bảng dữ liệu/list dùng chung, senior tự approve):
 * người dùng chê giao diện còn đơn giản. Nghiên cứu app tương tự
 * trước khi thiết kế: lưới quản trị HIS/EMR hiện đại (Epic/Oracle
 * Health admin console) + NHS/GOV.UK (chữ rõ, tương phản AA, vùng
 * bấm ≥44px) + bảng dữ liệu dashboard hiện đại (đầu bảng dính,
 * zebra/hover dò mắt, badge trạng thái có chấm màu kèm chữ — không
 * dựa vào màu đơn thuần, thanh công cụ tìm kiếm/lọc dạng thẻ,
 * thanh phân trang dạng thẻ có chỉ báo trang hiện tại, trạng thái
 * rỗng/đang tải giữ ngữ cảnh lưới thay vì một dòng chữ trần).
 *
 * Quyết định senior: primitive trình bày dùng chung cho các trang
 * danh sách/tra cứu (thuốc, hạng mục thu phí, vật tư, nhà cung cấp,
 * từ điển) + lớp CSS bảng toàn portal ở cuối globals.css
 * (dot-3300) để mọi bảng còn lại cũng được nâng cấp mà không sửa
 * từng trang. Chỉ trình bày: không đổi nghiệp vụ/API/route/handler,
 * giữ nguyên testid, aria-label, chữ trạng thái và thứ tự DOM mà
 * các khóa X-21/X-36 đang kiểm. Tiếng Việt có dấu đầy đủ.
 *
 * MẪU 3 S1 (user chọn, senior tự duyệt — docs/mau3-s1.md): badge
 * trạng thái/chip mã/chỉ báo phân trang bỏ nền màu sặc sỡ, về
 * trắng + viền xám #D8DDE0 + chữ đen (chấm xanh đậm duy nhất
 * #003087, cảnh báo xanh đậm/trắng, nguy hiểm giữ chữ đỏ đậm vì
 * là tín hiệu an toàn) qua lớp mẫu 3 cuối globals.css; nguyên văn chữ,
 * testid, aria giữ nguyên, bảng trải hết chiều ngang.
 */

export type StatusBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/**
 * Suy tông màu badge từ nguyên văn trạng thái đang hiển thị.
 * Chỉ đổi màu/chấm, không đổi chữ: giá trị lạ giữ tông trung tính,
 * không bịa trạng thái mới. Thứ tự kiểm: nguy hiểm → cảnh báo →
 * thành công → thông tin, để "Ngừng dùng" không bị "dùng" nuốt.
 */
export function statusBadgeTone(label: string): StatusBadgeTone {
  const text = label.trim().toLocaleLowerCase('vi-VN');
  if (!text || text === '—') return 'neutral';
  if (/(khóa|huỷ|hủy|lỗi|từ chối|thất bại)/u.test(text)) return 'danger';
  if (/(ngừng|tạm dừng|tạm ngưng|chờ|hết hạn|sắp hết)/u.test(text)) return 'warning';
  if (text === 'không') return 'warning';
  if (
    /(đang dùng|đang hoạt động|hoạt động|còn hiệu lực|đã duyệt|thành công)/u.test(text) ||
    text === 'có'
  ) {
    return 'success';
  }
  if (/(ngoại trú|nội trú|chung)/u.test(text)) return 'info';
  return 'neutral';
}

/** Badge trạng thái: chấm màu + nguyên văn chữ, đọc được không cần màu. */
export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone?: StatusBadgeTone;
}) {
  const resolved = tone ?? statusBadgeTone(label);
  return (
    <span className={`his-badge his-badge-${resolved}`}>
      <span aria-hidden="true" className="his-badge-dot" />
      {label}
    </span>
  );
}

/** Chip mã hệ thống (mã thuốc/mã loại…): mono, nền tint, không đổi giá trị. */
export function CodeChip({ label }: { label: string }) {
  return <span className="his-code-chip break-all">{label}</span>;
}

/**
 * Chỉ báo trang hiện tại trong thanh phân trang (chỉ thị giác:
 * nhãn đếm aria-live của trang đã đọc "trang X/Y" cho trình đọc
 * màn hình nên phần này ẩn khỏi cây trợ năng, tránh đọc trùng).
 */
export function PaginationSummary({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  return (
    <span aria-hidden="true" className="his-pagination-summary">
      Trang {page} / {totalPages}
    </span>
  );
}

/**
 * Đang tải lưới: khung xương hình bảng (DataStates premium) thay
 * dòng chữ trần; giữ testid + nguyên văn nhãn của nơi gọi.
 */
export function TableLoadingState({
  'data-testid': testId,
  label,
}: {
  'data-testid': string;
  label: string;
}) {
  return (
    <div data-testid={testId}>
      <GridLoadingState label={label} />
    </div>
  );
}

/**
 * Rỗng/không tìm thấy: minh họa + nguyên văn thông điệp của nơi
 * gọi làm tiêu đề, gợi ý bước tiếp theo thật (đổi từ khóa/lọc).
 * Giữ testid của nơi gọi để khóa e2e/unit cũ còn nguyên.
 */
export function TableEmptyState({
  'data-testid': testId,
  title,
  description = 'Thử xóa từ khóa hoặc đổi điều kiện lọc rồi tìm lại.',
}: {
  'data-testid': string;
  title: string;
  description?: ReactNode;
}) {
  return (
    <div data-testid={testId}>
      <GridEmptyState title={title} description={description} />
    </div>
  );
}
