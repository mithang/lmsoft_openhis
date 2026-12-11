import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí (cây) (ChargeCategory).
 * Dữ liệu gốc: ChargeCategory/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân loại phí (cây)"
      intro="Phân loại phí dạng cây (SysChargeCategory): cây phân loại phí + mã in ấn/báo cáo/BHYT."
      controller="ChargeCategory"
      kind="BLOCKED-NO-API"
      endpoint="ChargeCategory/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "dlmc", label: "Tên phân loại", placeholder: "Tên phân loại" },
          { name: "dlCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "ParentId", label: "Phân loại cha", placeholder: "Phân loại cha" },
          { name: "mzprintreportcode", label: "Mã in ngoại trú", placeholder: "Mã in ngoại trú" },
          { name: "mzprintbillcode", label: "Mã hóa đơn", placeholder: "Mã hóa đơn" },
          { name: "reportdlcode", label: "Mã báo cáo", placeholder: "Mã báo cáo" },
          { name: "mzzybz", label: "Cờ BHYT", placeholder: "Cờ BHYT" }]}
      submitLabel="Lưu phân loại phí"
      gridCaption="Danh sách phân loại phí"
    />
  );
}
