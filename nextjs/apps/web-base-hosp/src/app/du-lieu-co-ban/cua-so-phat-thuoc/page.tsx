import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cửa sổ phát thuốc (PharmacyWindow).
 * Dữ liệu gốc: PharmacyWindow/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cửa sổ phát thuốc"
      intro="Cửa sổ phát thuốc (SysPharmacyWindow): danh mục cửa sổ phát thuốc theo khoa dược."
      controller="PharmacyWindow"
      kind="BLOCKED-NO-API"
      endpoint="PharmacyWindow/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "yfckmc", label: "Tên cửa sổ", placeholder: "Tên cửa sổ" },
          { name: "yfckCode", label: "Mã cửa sổ", placeholder: "Mã cửa sổ" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu cửa sổ"
      gridCaption="Danh sách cửa sổ phát thuốc"
    />
  );
}
