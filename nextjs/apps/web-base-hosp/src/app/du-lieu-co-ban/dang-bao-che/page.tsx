import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dạng bào chế thuốc (SysMedicineFormulation).
 * Dữ liệu gốc: SysMedicineFormulation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dạng bào chế thuốc"
      intro="Dạng bào chế thuốc (SysMedicineFormulation): danh mục dạng bào chế + liên hệ cách dùng (CorrelationUsage). Dữ liệu tham chiếu thật (36 mục) cũng có ở trang chủ qua BaseAPI AllowAnonymous."
      controller="SysMedicineFormulation"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineFormulation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "jxmc", label: "Tên dạng bào chế", placeholder: "Tên dạng bào chế" },
          { name: "jxCode", label: "Mã dạng bào chế", placeholder: "Mã dạng bào chế" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu dạng bào chế"
      gridCaption="Danh sách dạng bào chế"
    />
  );
}
