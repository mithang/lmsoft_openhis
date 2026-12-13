import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Menu chức năng (Module).
 * Dữ liệu gốc: Module/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Menu chức năng"
      intro="Menu chức năng hệ thống (SysModule): cây menu + URL, đích mở, biểu tượng. Đây là bảng Sys_Module mà menu động của HOSP đọc qua GetMenuListByTopOrg."
      controller="Module"
      kind="BLOCKED-NO-API"
      endpoint="Module/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "ParentId", label: "Menu cha", placeholder: "Menu cha" },
          { name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "Name", label: "Tên menu", placeholder: "Tên menu" },
          { name: "EnName", label: "Tên tiếng Anh", placeholder: "Tên tiếng Anh" },
          { name: "UrlAddress", label: "Địa chỉ URL", placeholder: "Địa chỉ URL" },
          { name: "Target", label: "Đích mở", placeholder: "Đích mở" },
          { name: "Icon", label: "Biểu tượng", placeholder: "Biểu tượng" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "Description", label: "Mô tả", placeholder: "Mô tả" }]}
      submitLabel="Lưu menu"
      gridCaption="Danh sách menu"
    />
  );
}
