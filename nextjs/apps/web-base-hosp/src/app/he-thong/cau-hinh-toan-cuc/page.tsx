import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cấu hình toàn cục (SysGlobalConfig).
 * Dữ liệu gốc: SysGlobalConfig/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cấu hình toàn cục"
      intro="Cấu hình toàn cục (SysGlobalConfig): các tham số cấu hình hệ thống theo mã."
      controller="SysGlobalConfig"
      kind="BLOCKED-NO-API"
      endpoint="SysGlobalConfig/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "Name", label: "Tên cấu hình", placeholder: "Tên cấu hình" },
          { name: "Code", label: "Mã cấu hình", placeholder: "Mã cấu hình" },
          { name: "Value", label: "Giá trị", placeholder: "Giá trị" },
          { name: "Memo", label: "Ghi chú", placeholder: "Ghi chú" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu cấu hình"
      gridCaption="Danh sách cấu hình"
    />
  );
}
