import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chẩn đoán (SysDiagnosis).
 * Dữ liệu gốc: SysDiagnosis/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Chẩn đoán"
      intro="Chẩn đoán hệ thống (SysDiagnosis): danh mục chẩn đoán + ICD-10 + mã BHYT; có thêm trang phẫu thuật (Surgery/SurgeryFrom)."
      controller="SysDiagnosis"
      kind="BLOCKED-NO-API"
      endpoint="SysDiagnosis/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "zdmc", label: "Tên chẩn đoán", placeholder: "Tên chẩn đoán" },
          { name: "zdCode", label: "Mã chẩn đoán", placeholder: "Mã chẩn đoán" },
          { name: "zdlx", label: "Loại chẩn đoán", placeholder: "Loại chẩn đoán" },
          { name: "icd10", label: "Mã ICD-10", placeholder: "Mã ICD-10" },
          { name: "icd10fjm", label: "Mã phụ ICD-10", placeholder: "Mã phụ ICD-10" },
          { name: "gjybdm", label: "Mã BHYT quốc gia", placeholder: "Mã BHYT quốc gia" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "zdmc_yb", label: "Tên BHYT", placeholder: "Tên BHYT" }]}
      submitLabel="Lưu chẩn đoán"
      gridCaption="Danh sách chẩn đoán"
    />
  );
}
