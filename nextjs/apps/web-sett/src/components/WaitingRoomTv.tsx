'use client';

import { QueueBoard } from './QueueBoard';
import { WaitingRoomNotices } from './WaitingRoomNotices';

/**
 * Màn hình phòng chờ kết hợp #43 (dot-38) — ghép 3 thứ đã có, không endpoint mới:
 * - Bảng hàng đợi #3 ở chế độ số lớn (QueueBoard `tv`: tự làm mới 60 giây).
 * - Gọi số giọng nói #23 (nằm trong QueueBoard: khung "vừa gọi" + TTS tiếng
 *   Việt + chuông chú ý — trạng thái "đã gọi" chỉ local, reload là mất).
 * - Khối thông báo #32 xoay vòng (WaitingRoomNotices — nội dung tĩnh mẫu).
 *
 * Màn hình khóa điều hướng (như kiosk #22): KHÔNG render Shell/menu nhân
 * viên — chỉ nội dung phòng chờ. Trang chạy dưới phiên nhân viên đăng nhập
 * từ đầu ca (requireOperator ở page) — bản công khai không cần đăng nhập
 * nhân viên cần quyết riêng về xác thực khách, chưa có quyết.
 */
export function WaitingRoomTv() {
  return (
    <div data-testid="waiting-room-tv" className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">Màn hình phòng chờ</h1>
        <p className="mt-1 text-base text-slate-600">
          Hàng đợi khám theo khoa (số lớn) + gọi số bằng giọng nói + thông báo bệnh viện — tự làm
          mới mỗi 60 giây. Dữ liệu thật từ Sett.API.
        </p>
      </header>

      {/* (a) + (b): bảng hàng đợi số lớn + khung "vừa gọi" / gọi số TTS. */}
      <QueueBoard tv />

      {/* (c): thông báo xoay vòng. */}
      <div className="mt-6">
        <WaitingRoomNotices />
      </div>

      <p className="mt-6 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-800">
        Giới hạn thật: trạng thái “đã gọi” chỉ hiển thị trên màn hình này — không ghi vào cơ sở dữ
        liệu, tải lại trang là mất, không đồng bộ với màn hình chờ khác. Cần bấm “Bật âm thanh” một
        lần trước khi gọi số (trình duyệt chặn tự phát tiếng). Thông báo trên là nội dung mẫu chờ
        bệnh viện duyệt. Demo chỉ có 1 ca chờ nên màn hình demo chỉ có 1 dòng.
      </p>
    </div>
  );
}
