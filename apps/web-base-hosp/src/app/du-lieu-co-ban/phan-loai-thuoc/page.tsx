import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại thuốc (SysMedicineClassification).
 * Dữ liệu gốc: SysMedicineClassification/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân loại thuốc"
      intro="Phân loại thuốc (SysMedicineClassification): danh mục phân loại dược."
      controller="SysMedicineClassification"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineClassification/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "ypflmc", label: "Tên phân loại", placeholder: "Tên phân loại" },
          { name: "ypflCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "bz", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phân loại thuốc"
      gridCaption="Danh sách phân loại thuốc"
    />
  );
}
