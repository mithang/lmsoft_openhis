import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý báo cáo (ReportManagement).
 * Dữ liệu gốc: ReportManagement/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quản lý báo cáo"
      intro="Quản lý báo cáo (SysReportManagement): danh mục báo cáo + cây chi tiết báo cáo (MianForm)."
      controller="ReportManagement"
      kind="BLOCKED-NO-API"
      endpoint="ReportManagement/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "HospitalCode", label: "Mã bệnh viện", placeholder: "Mã bệnh viện" },
          { name: "ReportName", label: "Tên báo cáo", placeholder: "Tên báo cáo" },
          { name: "Name", label: "Tên", placeholder: "Tên" },
          { name: "ReportCode", label: "Mã báo cáo", placeholder: "Mã báo cáo" },
          { name: "SystemCode", label: "Mã hệ thống", placeholder: "Mã hệ thống" }]}
      submitLabel="Lưu báo cáo"
      gridCaption="Danh sách báo cáo"
    />
  );
}
