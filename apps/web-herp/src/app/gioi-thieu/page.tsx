import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu (Home/About.cshtml, trang tĩnh DONE).
 */
export default async function GioiThieuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu — Herp Vật tư &amp; Kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Portal Vật tư &amp; Kho (Herp) của hệ thống OpenHIS: quản lý mua hàng, nhập kho, xuất kho, tồn kho, kiểm kê, điều chuyển và báo cáo vật tư y tế cho bệnh viện.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <p><strong>Luồng nghiệp vụ chuẩn:</strong> kế hoạch mua hàng → đơn mua hàng → phiếu mua → hóa đơn → giao hàng → thanh toán → nhập kho → xuất kho / cấp phát cho khoa → tồn kho → kiểm kê → kết chuyển → báo cáo.</p>
        <p className="mt-2"><strong>Phạm vi đợt 3:</strong> đăng nhập thật qua BFF (CheckPwd, AppId Herp) + UI shell đầy đủ; dữ liệu kho nghiệp vụ đang BLOCKED-NO-API, dữ liệu phân quyền đang BLOCKED-JWT — xem chi tiết trong ROUTE-INVENTORY.md.</p>
      </div>
    </Shell>
  );
}
