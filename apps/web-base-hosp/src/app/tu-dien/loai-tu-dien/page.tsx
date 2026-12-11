import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Loại từ điển (ItemsType).
 * Dữ liệu gốc: ItemsType/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Loại từ điển"
      intro="Loại từ điển (SysItemsType): cây loại từ điển (cha–con) để nhóm các mục từ điển."
      controller="ItemsType"
      kind="BLOCKED-NO-API"
      endpoint="ItemsType/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "ParentId", label: "Loại cha", placeholder: "Loại cha" },
          { name: "Name", label: "Tên loại", placeholder: "Tên loại" },
          { name: "Code", label: "Mã loại", placeholder: "Mã loại" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "Description", label: "Mô tả", placeholder: "Mô tả" }]}
      submitLabel="Lưu loại từ điển"
      gridCaption="Danh sách loại từ điển"
    />
  );
}
