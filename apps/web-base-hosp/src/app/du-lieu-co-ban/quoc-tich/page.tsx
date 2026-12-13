import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quốc tịch (SysNationality).
 * Dữ liệu gốc: SysNationality/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quốc tịch"
      intro="Quốc tịch (SysNationality): danh mục quốc tịch dùng trong hồ sơ bệnh nhân."
      controller="SysNationality"
      kind="BLOCKED-NO-API"
      endpoint="SysNationality/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "gjmc", label: "Tên quốc tịch", placeholder: "Tên quốc tịch" },
          { name: "gjCode", label: "Mã quốc tịch", placeholder: "Mã quốc tịch" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu quốc tịch"
      gridCaption="Danh sách quốc tịch"
    />
  );
}
