import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Ủy quyền thuốc (SysMedicineAuthority).
 * Dữ liệu gốc: SysMedicineAuthority/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Ủy quyền thuốc"
      intro="Ủy quyền thuốc (SysMedicineAuthority): danh mục ủy quyền dùng thuốc theo thuộc tính/phân loại/khoa."
      controller="SysMedicineAuthority"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineAuthority/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "qxCode", label: "Mã ủy quyền", placeholder: "Mã ủy quyền" },
          { name: "qxmc", label: "Tên ủy quyền", placeholder: "Tên ủy quyền" },
          { name: "rel_lxcode", label: "Loại liên hệ", placeholder: "Loại liên hệ" },
          { name: "div_ypsx", label: "Thuộc tính thuốc", placeholder: "Thuộc tính thuốc" },
          { name: "div_sfdl", label: "Phân loại phí", placeholder: "Phân loại phí" },
          { name: "sfdlCode", label: "Mã phân loại", placeholder: "Mã phân loại" },
          { name: "div_kss", label: "Khoa", placeholder: "Khoa" },
          { name: "rel_value", label: "Giá trị liên hệ", placeholder: "Giá trị liên hệ" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu ủy quyền"
      gridCaption="Danh sách ủy quyền thuốc"
    />
  );
}
