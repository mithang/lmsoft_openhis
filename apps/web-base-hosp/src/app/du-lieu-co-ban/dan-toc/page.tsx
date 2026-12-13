import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dân tộc (SysNation).
 * Dữ liệu gốc: SysNation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dân tộc"
      intro="Dân tộc (SysNation): danh mục dân tộc dùng trong hồ sơ bệnh nhân."
      controller="SysNation"
      kind="BLOCKED-NO-API"
      endpoint="SysNation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "mzmc", label: "Tên dân tộc", placeholder: "Tên dân tộc" },
          { name: "mzCode", label: "Mã dân tộc", placeholder: "Mã dân tộc" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu dân tộc"
      gridCaption="Danh sách dân tộc"
    />
  );
}
