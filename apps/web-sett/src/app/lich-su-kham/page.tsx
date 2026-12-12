import { Shell } from '@/components/Shell';
import { VisitTimeline } from '@/components/VisitTimeline';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-su-kham — Lịch sử khám ngoại trú, timeline hành chính (tính năng #6,
 * nghiên cứu 2026-12-12). ROUTE MỚI: dòng thời gian các lần khám ngoại trú
 * của một bệnh nhân, mới nhất lên đầu — ngày/giờ đăng ký, khoa, bác sĩ, số
 * thứ tự, phí khám đã trả (ghf/zlf), loại đối tượng, trạng thái đăng ký.
 * Dữ liệu THẬT qua CHỈ 2 BFF đã wire (reg-record + registration, Sett.API
 * 7002, không cần JWT); gộp theo khóa mzh ở phía client.
 *
 * Bản nội bộ cho lễ tân/thu ngân/bác sĩ (session nhân viên qua
 * requireOperator). Bản công khai cho bệnh nhân tự xem cần quyết riêng về
 * xác thực khách — chưa có quyết nên không làm ở đây.
 * Phân biệt với #2 (/tra-cuu-benh-nhan tra cứu MỘT lần): #6 xem CHUỖI nhiều
 * lần theo thời gian. Chỉ hành chính + phí — KHÔNG có chẩn đoán/ghi chú/
 * vitals/đơn thuốc nên KHÔNG gắn nhãn "After Visit Summary" / "Tóm tắt sau
 * khám". Nút thanh toán/đặt lịch chỉ hiển thị chặn thật (sett-write /
 * sett-booking), không nút giả.
 */
export default async function LichSuKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lịch sử khám ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Dòng thời gian các lần khám ngoại trú của một bệnh nhân — mới nhất lên đầu. Đây là timeline hành chính (ngày
        giờ đăng ký, khoa, bác sĩ, số thứ tự, phí khám đã trả, loại đối tượng, trạng thái đăng ký); không có chẩn đoán,
        ghi chú hay đơn thuốc. Bấm vào một lần khám để xem chi tiết lần đó (tra cứu tổng hợp) hoặc xét nghiệm của lần
        đó. Đánh dấu “Chọn để so sánh” ở 2 lần khám để xem bảng so sánh cạnh nhau (chỉ hành chính + phí).
      </p>
      <VisitTimeline />
    </Shell>
  );
}
