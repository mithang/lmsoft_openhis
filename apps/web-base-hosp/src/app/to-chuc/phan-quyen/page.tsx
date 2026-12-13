import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân quyền vai trò (RoleAuthorize).
 * Dữ liệu gốc: RoleAuthorize/GetPermissionTree?roleId → ISysModuleDmnService.GetMenuListByOrg + IRoleAuthorizeApp (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân quyền vai trò"
      intro="Cây quyền hệ thống (menu + nút) theo vai trò (SysRoleAuthorize): menu hiệu lực + danh sách quyền đã gán của vai trò."
      controller="RoleAuthorize"
      kind="BLOCKED-NO-API"
      endpoint="RoleAuthorize/GetPermissionTree?roleId → ISysModuleDmnService.GetMenuListByOrg + IRoleAuthorizeApp (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "roleId", label: "Mã vai trò", placeholder: "Mã vai trò" }]}
      submitLabel="Lưu phân quyền"
      gridCaption="Cây quyền theo vai trò"
      formNote="Controller gốc chỉ có GetPermissionTree(roleId) — không có Form thêm/sửa; trang hiển thị cây quyền menu+nút theo vai trò."
    />
  );
}
