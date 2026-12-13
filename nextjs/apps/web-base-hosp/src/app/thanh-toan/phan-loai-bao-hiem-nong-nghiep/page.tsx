import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại BH nông nghiệp (SysAgriInsuranceChargeCategory).
 * Dữ liệu gốc: SysAgriInsuranceChargeCategory/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân loại BH nông nghiệp"
      intro="Phân loại phí bảo hiểm nông nghiệp (SysAgriInsuranceChargeCategory): danh mục phân loại phí BH nông thôn."
      controller="SysAgriInsuranceChargeCategory"
      kind="BLOCKED-NO-API"
      endpoint="SysAgriInsuranceChargeCategory/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "dlmc", label: "Tên phân loại", placeholder: "Tên phân loại" },
          { name: "dlCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "mzzybz", label: "Cờ BHYT", placeholder: "Cờ BHYT" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu phân loại"
      gridCaption="Danh sách phân loại BH nông nghiệp"
    />
  );
}
