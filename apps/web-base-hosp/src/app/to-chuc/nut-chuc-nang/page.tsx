import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Nút chức năng (ModuleButton).
 * Dữ liệu gốc: ModuleButton/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Nút chức năng"
      intro="Nút chức năng trong menu (SysModuleButton): nút gắn với từng menu, có nhân bản nút (CloneButton)."
      controller="ModuleButton"
      kind="BLOCKED-NO-API"
      endpoint="ModuleButton/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "Name", label: "Tên nút", placeholder: "Tên nút" },
          { name: "Code", label: "Mã nút", placeholder: "Mã nút" },
          { name: "UrlAddress", label: "Địa chỉ URL", placeholder: "Địa chỉ URL" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "Description", label: "Mô tả", placeholder: "Mô tả" }]}
      submitLabel="Lưu nút chức năng"
      gridCaption="Danh sách nút chức năng"
    />
  );
}
