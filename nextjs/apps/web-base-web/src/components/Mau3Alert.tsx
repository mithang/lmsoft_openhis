import type { ReactNode } from 'react';

/**
 * Vòng 46 S2 web-base-web — hộp cảnh báo mẫu 3 của riêng cổng này.
 *
 * Khuyết thật đã sửa: hộp cảnh báo dùng chung của gói giao diện
 * tô nền phấn theo mức độ (hồng cho lỗi, vàng cho cảnh báo, xanh
 * nhạt cho thông tin) kèm biểu tượng cảm xúc, lệch hẳn hướng
 * trắng trong nghiêm túc, một xanh biển duy nhất, không thẻ
 * nhiều màu của mẫu 3; lớp nhuộm trong globals.css không phủ
 * các nền phấn đó nên chúng hiện thật trên trang chủ, biểu đồ
 * số lượng người khám và biểu mẫu đăng nhập. Hộp này thay thế
 * tại chỗ dùng: nền trắng trải hết chiều ngang vùng chứa, viền
 * xám nhạt, vạch trái một xanh biển đậm #003087 (đỏ chỉ cho
 * lỗi thật), chữ tối, không biểu tượng cảm xúc, không bóng,
 * không chuyển màu. Mức độ đọc được bằng chữ tiêu đề và vạch
 * trái, không chỉ dựa vào màu nền.
 *
 * Ngữ nghĩa giữ nguyên như hộp cũ: role="alert" để trình đọc
 * màn hình đọc ngay, tiêu đề đậm đứng trước nội dung; không
 * đổi chữ, dữ liệu, liên kết hay logic của nơi dùng.
 */
export type Mau3AlertTone = 'danger' | 'warning' | 'info';

export function Mau3Alert({
  tone = 'info',
  title,
  children,
}: {
  tone?: Mau3AlertTone;
  title?: string;
  children: ReactNode;
}) {
  const danger = tone === 'danger';
  return (
    <div
      role="alert"
      className={`w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 bg-white px-4 py-3 text-sm text-[#212b32] shadow-none ${
        danger ? 'border-l-red-700' : 'border-l-[#003087]'
      }`}
    >
      {title ? (
        <p
          className={`min-w-0 break-words font-bold leading-relaxed [overflow-wrap:anywhere] ${
            danger ? 'text-red-800' : 'text-[#212b32]'
          }`}
        >
          {title}
        </p>
      ) : null}
      <div className="min-w-0 break-words leading-relaxed [overflow-wrap:anywhere]">
        {children}
      </div>
    </div>
  );
}
