import { Shell } from '@/components/Shell';
import { InHosSummary } from '@/components/InHosSummary';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tom-tat-nam-vien — Tóm tắt đợt nằm viện, chỉ hành chính + viện phí (tính
 * năng #7, nghiên cứu 2026-12-12 §3 #7). ROUTE MỚI: một đợt nằm viện — ngày
 * nhập/ra viện, số ngày nằm, khu/buồng/giường, đối tượng, trạng thái, hóa
 * đơn chưa thanh toán, xét nghiệm trong đợt.
 * Dữ liệu THẬT qua CHỈ 3 BFF đã wire (in-hos-patients + in-hos-bill-unpaid
 * + lis-report ywlx=2, Sett.API 7002, không cần JWT); gộp theo khóa zyh/kh
 * ở phía client.
 *
 * Bản nội bộ cho lễ tân/thu ngân/điều dưỡng (session nhân viên qua
 * requireOperator). Bản công khai cho bệnh nhân tự xem cần quyết riêng về
 * xác thực khách — chưa có quyết nên không làm ở đây.
 * Đây là "Tóm tắt hành chính đợt nằm viện" — KHÔNG phải discharge summary
 * lâm sàng (không có nội dung lâm sàng nội trú từ endpoint nào). Nút thanh
 * toán/quyết toán ra viện chỉ hiển thị chặn thật (sett-write / sett-booking),
 * không nút giả. Demo: hóa đơn + xét nghiệm đang rỗng thật với zyh 01000
 * (0 dòng) — hiển thị đúng trạng thái empty, không bịa số tiền.
 */
export default async function TomTatNamVienPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tóm tắt đợt nằm viện</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tóm tắt hành chính mỗi đợt nằm viện — ngày nhập viện, số ngày nằm, khu/buồng/giường, hóa đơn chưa thanh toán,
        xét nghiệm trong đợt. Không phải bản tóm tắt ra viện lâm sàng (discharge summary): không có chẩn đoán, điều
        trị, thuốc trong đợt hay ghi chú bác sĩ.
      </p>
      <InHosSummary />
    </Shell>
  );
}
