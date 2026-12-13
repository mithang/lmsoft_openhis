import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý từ điển (ItemsData).
 * Dữ liệu gốc: ItemsData/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quản lý từ điển"
      intro="Từ điển dùng chung (SysItems): các mục từ điển key–value theo cơ sở (bao gồm cả mục vô hiệu)."
      controller="ItemsData"
      kind="BLOCKED-NO-API"
      endpoint="ItemsData/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "Name", label: "Tên mục", placeholder: "Tên mục" },
          { name: "Code", label: "Mã mục", placeholder: "Mã mục" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "Description", label: "Mô tả", placeholder: "Mô tả" }]}
      submitLabel="Lưu mục từ điển"
      gridCaption="Danh sách từ điển"
    />
  );
}
