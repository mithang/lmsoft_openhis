import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Vai trò (Role).
 * Dữ liệu gốc: Role/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Vai trò"
      intro="Vai trò hệ thống (SysRole): vai trò + cây quyền (permissionTree) gán trong form; phân quyền chi tiết ở trang Phân quyền vai trò."
      controller="Role"
      kind="BLOCKED-NO-API"
      endpoint="Role/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "Name", label: "Tên vai trò", placeholder: "Tên vai trò" },
          { name: "Code", label: "Mã vai trò", placeholder: "Mã vai trò" },
          { name: "px", label: "Thứ tự", placeholder: "Thứ tự" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" },
          { name: "Description", label: "Mô tả", placeholder: "Mô tả" },
          { name: "permissionTree", label: "Cây quyền", placeholder: "Cây quyền" }]}
      submitLabel="Lưu vai trò"
      gridCaption="Danh sách vai trò"
    />
  );
}
