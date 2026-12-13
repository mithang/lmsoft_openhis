import { WaitingRoomTv } from '@/components/WaitingRoomTv';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /man-hinh-phong-cho — Màn hình phòng chờ kết hợp #43 (dot-38, nghiên cứu
 * đợt 5 §3 #43): route riêng cho TV/màn hình treo ở phòng chờ, ghép 3 thứ
 * đã có thành một màn hình tự chạy — (a) bảng hàng đợi #3 ở chế độ số lớn,
 * (b) khung "vừa gọi" + gọi số giọng nói #23 (TTS tiếng Việt, chuông chú
 * ý), (c) khối thông báo #32 xoay vòng. Tự làm mới 60 giây như #11 (wall
 * mode). Không endpoint mới, không endpoint ghi.
 *
 * Màn hình khóa điều hướng (như kiosk #22): KHÔNG render Shell/menu nhân
 * viên. Chạy dưới phiên nhân viên đăng nhập từ đầu ca (requireOperator như
 * #2/#3) — bản công khai không cần đăng nhập nhân viên cần quyết riêng về
 * xác thực khách, chưa có quyết. KHÔNG động middleware.
 */
export default async function ManHinhPhongChoPage() {
  await requireOperator();
  return <WaitingRoomTv />;
}
