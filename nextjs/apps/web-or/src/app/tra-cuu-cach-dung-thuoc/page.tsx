import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { DrugUsageDictionary } from '@/components/DrugUsageDictionary';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-cach-dung-thuoc — Tra cứu cách dùng thuốc, TỪ ĐIỂN DANH MỤC (tính năng #44, dot-39).
 * Dữ liệu THẬT qua BFF OR /api/drug-usage + /api/drug-formulations
 * (BaseAPI AllowAnonymous GetMediUsageList 43 dòng + GetDrugFormulationUsageList 36 dòng).
 * Đây KHÔNG phải đơn thuốc của bệnh nhân: không có liều cụ thể, không tác dụng
 * phụ/lưu ý, không refill, không cảnh báo tương tác thuốc. Tên dạng bào chế
 * (jxCode) không có nguồn đọc công khai nên hiển thị mã thô.
 * Panel tra cứu tham chiếu đặt cạnh trang gây mê: link từ /gay-me (route
 * mới thay vì nhét panel vào phiếu gây mê đang BLOCKED-NO-API — không phá vỡ
 * form hiện có). Bấm "Chép mã" chép yfCode vào ô nhập (copy client-side),
 * không ghi DB. Panel này không thay thế phiếu gây mê của OR
 * (vốn BLOCKED-JWT/NO-API).
 */
export default async function TraCuuCachDungThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu cách dùng thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển danh mục cách dùng thuốc và dạng bào chế dùng kèm — để bác sĩ gây mê tra cứu khi
        chuẩn bị thuốc mê ở OR, không cần mở sang Sett. Đây là danh mục chung,{' '}
        <strong>không phải đơn thuốc của một bệnh nhân</strong>: không có liều cụ thể cho từng người,
        không có tác dụng phụ/lưu ý, không có chức năng xin cấp lại thuốc (refill), không có
        cảnh báo tương tác thuốc.
      </p>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu tham chiếu này không thay thế phiếu gây mê của OR (phiếu gây mê vẫn đang bị chặn
        đã nối thật — xem trang <a className="text-teal-700 underline" href="/gay-me">Gây mê</a>).
      </p>
      <div className="mt-4">
        <DrugUsageDictionary />
      </div>
    </Shell>
  );
}
