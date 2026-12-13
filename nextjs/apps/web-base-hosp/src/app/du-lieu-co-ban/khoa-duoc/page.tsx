import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoa dược (PharmacyDepartment).
 * Dữ liệu gốc: PharmacyDepartment/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Khoa dược"
      intro="Khoa dược (SysPharmacyDepartment): danh mục khoa dược + thuốc được mở cho khoa (OpenMedicine)."
      controller="PharmacyDepartment"
      kind="BLOCKED-NO-API"
      endpoint="PharmacyDepartment/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "yfbmmc", label: "Tên khoa dược", placeholder: "Tên khoa dược" },
          { name: "yfbmCode", label: "Mã khoa dược", placeholder: "Mã khoa dược" },
          { name: "ksCode", label: "Mã khoa", placeholder: "Mã khoa" },
          { name: "ynwbz", label: "Cờ nội trú/ngoại trú", placeholder: "Cờ nội trú/ngoại trú" },
          { name: "yjbmjb", label: "Cấp bậc", placeholder: "Cấp bậc" },
          { name: "fybz", label: "Cờ phát thuốc", placeholder: "Cờ phát thuốc" },
          { name: "mzzybz", label: "Cờ BHYT", placeholder: "Cờ BHYT" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" }]}
      submitLabel="Lưu khoa dược"
      gridCaption="Danh sách khoa dược"
    />
  );
}
