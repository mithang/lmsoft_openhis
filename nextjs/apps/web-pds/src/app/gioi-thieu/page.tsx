import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu (Home/About, trang tĩnh).
 * Gốc .NET: HomeController.About() trả view tĩnh Views/Home/About.cshtml.
 * Không có dữ liệu động nên DONE — không cần BFF.
 */
export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu — Hệ thống dược</h1>
      <p className="mt-1 text-sm text-slate-600">
        Portal dược (PDS) — quản lý thuốc toàn viện: nhập thuốc, tồn kho, phát thuốc
        ngoại trú và nội trú, kiểm kê, điều chỉnh giá và cảnh báo hết hạn.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Luồng nghiệp vụ chính</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Mua thuốc / đặt hàng nhà cung cấp, theo dõi trạng thái đơn.</li>
          <li>Nhập kho thuốc theo phiếu nhập, ghi nhận lô và hạn dùng.</li>
          <li>Tồn kho theo thuốc và dược; cấp phát cho khoa, chuyển kho, trả hàng.</li>
          <li>Phát thuốc ngoại trú (qua Sett.API) và nội trú theo y lệnh.</li>
          <li>Kiểm kê định kỳ, duyệt điều chỉnh giá, cảnh báo thuốc quá hạn / sắp hết hạn.</li>
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          Dữ liệu nghiệp vụ đã nối thật qua API parity bọc logic gốc; mục còn chặn (mẫu in, tích hợp ngoài, chờ quyết) ghi rõ ở từng trang.
          Trang này chỉ mô tả luồng, không chứa số liệu.
        </p>
      </div>
    </Shell>
  );
}
