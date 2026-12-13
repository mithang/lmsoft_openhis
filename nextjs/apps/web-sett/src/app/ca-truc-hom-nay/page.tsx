import { Shell } from '@/components/Shell';
import { ShiftHandoverBoard } from '@/components/ShiftHandoverBoard';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ca-truc-hom-nay — Bảng tin ca trực / bàn giao ca (chỉ đọc), tính năng
 * #74 (nghiên cứu đợt 6 §3 #74). Cấu trúc I-PASS, chỉ hiện phần dữ liệu đã
 * có, KHÔNG ô nhập text bàn giao, KHÔNG nút ghi/nhắn tin, KHÔNG AI tóm tắt:
 * - I — Lịch trực hôm nay qua BFF đã wire /api/sett/booking-schedule
 *   (Y009, ksrq=jsrq=hôm nay). Demo RỖNG THẬT: 206 lịch trực toàn
 *   10–11/2024, đã qua; code gốc chỉ trả lịch từ hôm nay trở đi.
 * - S — Thông báo hệ thống: DỪNG (quyết dot-64) — Msg_NoticeQueue demo 0
 *   dòng, không gọi BFF nào; link sang /thong-bao (trang tĩnh #32, tin
 *   mẫu — không phải dữ liệu thật).
 * - P — Bệnh nhân nội trú qua BFF đã wire /api/sett/in-hos-patients,
 *   tách "đang nằm" (cyrq rỗng) / "đã ra viện" (cyrq có giá trị). Demo:
 *   0 đang nằm, 1 đã ra viện (zyh 01000). Chưa lọc được "khoa mình" vì
 *   phiên đăng nhập không chứa thông tin khoa của tài khoản — hiện toàn
 *   bộ BN kèm tên khoa, không giả vờ đã lọc.
 * - S — Tóm tắt & khuyến nghị: panel chặn thật (viết/nhắn bàn giao là
 *   ghi — chờ quyết #1; không AI tóm tắt). Mục A — Đánh giá không có
 *   nguồn dữ liệu nên không render thành dữ liệu.
 * Tên BN tiếng Trung giữ nguyên + nhãn "tên gốc", không tự dịch.
 */
export default async function CaTrucHomNayPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảng tin ca trực / Bàn giao ca</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bảng tin ca trực hôm nay cho ca bàn giao — lịch trực, thông báo hệ thống và bệnh nhân nội trú, xếp theo cấu
        trúc I-PASS. Chỉ xem: viết bàn giao và nhắn tin bàn giao chưa được mở (xem trạng thái chặn thật ở cuối trang).
      </p>
      <ShiftHandoverBoard />
    </Shell>
  );
}
