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
 *
 * Vòng 60 S2: quy tắc globals.css ngoài lớp tiện ích gắn vạch
 * trái theo màu chữ hiện tại cho mọi role="alert" trong main
 * và thắng lớp border-l-*, nên màu chữ hộp ngoài phải đặt theo
 * vạch (đỏ lỗi, một xanh còn lại) như Mau3States vòng 55–59;
 * trước đây hộp ngoài chữ tối #212b32 nên vạch hiện xám đậm ở
 * cả sáu nơi dùng, kể cả hộp lỗi. Chữ nội dung giữ tối tường
 * minh ở khối trong.
 *
 * Vòng 71 S2: hộp ngoài và khối chữ trong căn trái tường
 * minh, khối chữ trải hết chiều ngang — nơi dùng căn giữa
 * không còn kéo theo hộp cảnh báo; giữ nguyên vạch một xanh,
 * đỏ chỉ cho lỗi thật.
 *
 * Vòng 72 S3 a11y: vạch trái có Highlight ở forced-colors như
 * DetailGroups vòng 71/Mau3States vòng 72; giao diện thường
 * giữ nguyên.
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
      className={`w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 bg-white px-4 py-3 text-left text-sm shadow-none forced-colors:border-l-[Highlight] ${
        danger ? 'border-l-red-700' : 'border-l-[#003087]'
      } ${danger ? 'text-red-800' : 'text-[#003087]'}`}
    >
      {title ? (
        <p
          className={`w-full min-w-0 max-w-none break-words text-left font-bold leading-relaxed [overflow-wrap:anywhere] ${
            danger ? 'text-red-800' : 'text-[#212b32]'
          }`}
        >
          {title}
        </p>
      ) : null}
      <div className="w-full min-w-0 max-w-none break-words text-left leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">
        {children}
      </div>
    </div>
  );
}
