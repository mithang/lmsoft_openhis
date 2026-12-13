import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chứng hậu Đông y (SysTCMSyndrome).
 * Dữ liệu gốc: SysTCMSyndrome/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Chứng hậu Đông y"
      intro="Chứng hậu Đông y (SysTCMSyndrome): danh mục chứng hậu dùng trong khám Đông y."
      controller="SysTCMSyndrome"
      kind="BLOCKED-NO-API"
      endpoint="SysTCMSyndrome/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "zhmc", label: "Tên chứng hậu", placeholder: "Tên chứng hậu" },
          { name: "zhCode", label: "Mã chứng hậu", placeholder: "Mã chứng hậu" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "wb", label: "Mã ngũ bút", placeholder: "Mã ngũ bút" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu chứng hậu"
      gridCaption="Danh sách chứng hậu"
    />
  );
}
