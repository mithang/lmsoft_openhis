import { Shell } from '@/components/Shell';
import { RecordSummary } from '@/components/RecordSummary';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tom-tat-ho-so — Tóm tắt hồ sơ hành chính một trang, in được (tính năng
 * #35, nghiên cứu 2026-12-12 §#35, pattern MyChart Health Summary S21/S22).
 * ROUTE MỚI: ghép sẵn các khối đã có thành một trang duy nhất để in/mang đi
 * tái khám: (1) thông tin định danh BN (từ #2), (2) 4 lần khám ngoại trú gần
 * nhất (#6), (3) đợt nằm viện gần nhất (#7), (4) số tiền khám đã trả
 * (ghf/zlf) — kèm nút In/Lưu PDF (mẫu #18).
 * Dữ liệu THẬT qua CHỈ các BFF đã wire cho #2/#6/#7 (Sett.API 7002, không
 * cần JWT); không endpoint mới, không endpoint ghi.
 *
 * Bản nội bộ cho lễ tân/thu ngân (session nhân viên qua requireOperator).
 * Bản công khai cho bệnh nhân tự xem cần quyết riêng về xác thực khách —
 * chưa có quyết nên không làm ở đây.
 * Đây là tóm tắt HÀNH CHÍNH + VIỆN PHÍ — KHÔNG phải tóm tắt y khoa (không
 * có chẩn đoán, dị ứng, tiêm chủng, thuốc đang dùng) và KHÔNG phải bản sao
 * hồ sơ chính thức có đóng dấu. Demo: xét nghiệm/nợ nội trú rỗng thật
 * (0 dòng) — hiển thị đúng trạng thái empty, không bịa số tiền.
 */
export default async function TomTatHoSoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tóm tắt hồ sơ của tôi</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tóm tắt hồ sơ hành chính một trang — thông tin định danh, 4 lần khám ngoại trú gần nhất, đợt nằm viện gần
        nhất và số tiền khám đã trả — để in ra mang đi tái khám. Đây là tóm tắt hành chính + viện phí, không phải
        tóm tắt y khoa: không có chẩn đoán, dị ứng, tiêm chủng hay thuốc đang dùng.
      </p>
      <RecordSummary />
    </Shell>
  );
}
