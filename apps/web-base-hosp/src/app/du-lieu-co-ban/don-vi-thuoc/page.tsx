import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn vị thuốc (SysMedicineUnit).
 * Dữ liệu gốc: SysMedicineUnit/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đơn vị thuốc"
      intro="Đơn vị thuốc (SysMedicineUnit): danh mục đơn vị tính của thuốc."
      controller="SysMedicineUnit"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineUnit/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "ypdwmc", label: "Tên đơn vị", placeholder: "Tên đơn vị" },
          { name: "ypdwCode", label: "Mã đơn vị", placeholder: "Mã đơn vị" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu đơn vị thuốc"
      gridCaption="Danh sách đơn vị thuốc"
    />
  );
}
