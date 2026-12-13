import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Danh mục phân loại phí (SysChargeClassification).
 * Dữ liệu gốc: SysChargeClassification/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Danh mục phân loại phí"
      intro="Danh mục phân loại phí (SysChargeClassification): bảng phân loại phí theo cơ sở."
      controller="SysChargeClassification"
      kind="BLOCKED-NO-API"
      endpoint="SysChargeClassification/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "flCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "flmc", label: "Tên phân loại", placeholder: "Tên phân loại" },
          { name: "ParentId", label: "Phân loại cha", placeholder: "Phân loại cha" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phân loại phí"
      gridCaption="Danh sách phân loại phí"
    />
  );
}
