import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí bệnh án (SysMedicalRecordChargeCategory).
 * Dữ liệu gốc: SysMedicalRecordChargeCategory/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân loại phí bệnh án"
      intro="Phân loại phí bệnh án (SysMedicalRecordChargeCategory): danh mục phân loại phí dùng cho bệnh án."
      controller="SysMedicalRecordChargeCategory"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicalRecordChargeCategory/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "dlmc", label: "Tên phân loại", placeholder: "Tên phân loại" },
          { name: "dlCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phân loại"
      gridCaption="Danh sách phân loại phí bệnh án"
    />
  );
}
