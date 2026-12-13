import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quan hệ loại phí (SysChargeCategoryTypeRelation).
 * Dữ liệu gốc: SysChargeCategoryTypeRelation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quan hệ loại phí"
      intro="Quan hệ loại phí (SysChargeCategoryTypeRelation): liên hệ loại phí với phân loại."
      controller="SysChargeCategoryTypeRelation"
      kind="BLOCKED-NO-API"
      endpoint="SysChargeCategoryTypeRelation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "Type", label: "Loại", placeholder: "Loại" },
          { name: "dlCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu quan hệ"
      gridCaption="Danh sách quan hệ loại phí"
    />
  );
}
