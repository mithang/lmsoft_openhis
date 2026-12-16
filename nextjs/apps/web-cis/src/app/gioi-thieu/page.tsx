import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu (Home/About, trang tĩnh).
 * Gốc .NET: CIS không có action About riêng; trang này mô tả luồng khám
 * ngoại trú của portal (đăng ký → khám → chỉ định → thuốc → viện phí → ra viện).
 * Không có dữ liệu động nên DONE — không cần BFF.
 */
export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu — Khám chữa bệnh ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Portal khám chữa bệnh ngoại trú (CIS) — đăng ký khám, khám bệnh, chỉ định xét nghiệm/CĐHA,
        đơn thuốc, truyền dịch, nhập viện và báo cáo. Thiết kế theo chuẩn Epic Ambulatory / Athenahealth.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Luồng nghiệp vụ chính</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Đăng ký khám / đặt lịch hẹn theo khoa, ngày hẹn và bác sĩ.</li>
          <li>Khám bệnh (encounter): chẩn đoán, chỉ định xét nghiệm/CĐHA, phẫu thuật, vật lý trị liệu.</li>
          <li>Kê đơn thuốc (kiểm tra dị ứng/liều), đơn thuốc điện tử.</li>
          <li>Truyền dịch / tiêm, thực hiện và duyệt y lệnh nội trú.</li>
          <li>Nhập viện, xếp giường, sinh hiệu, chuẩn bị và trả thuốc nội trú.</li>
          <li>Viện phí và ra viện (qua Sett.API — cần token Sett.API).</li>
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          Dữ liệu nghiệp vụ đã nối thật qua API parity bọc logic gốc; mục còn chặn (mẫu in, tích hợp ngoài, chờ quyết) ghi rõ ở từng trang.
          Trang này chỉ mô tả luồng, không chứa số liệu.
        </p>
      </div>
    </Shell>
  );
}
