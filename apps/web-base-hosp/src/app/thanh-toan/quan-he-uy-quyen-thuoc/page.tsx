import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quan hệ ủy quyền thuốc (SysMedicineAuthorityRelation).
 * Dữ liệu gốc: SysMedicineAuthorityRelation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quan hệ ủy quyền thuốc"
      intro="Quan hệ ủy quyền thuốc (SysMedicineAuthorityRelation): gán ủy quyền thuốc cho nhân viên theo chức vụ."
      controller="SysMedicineAuthorityRelation"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineAuthorityRelation/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "txt_keyword", label: "Từ khóa tìm kiếm", placeholder: "Từ khóa tìm kiếm" },
          { name: "staffDuty", label: "Chức vụ nhân viên", placeholder: "Chức vụ nhân viên" }]}
      submitLabel="Lưu quan hệ ủy quyền"
      gridCaption="Danh sách quan hệ ủy quyền"
      formNote="Form gốc (SysMedicineAuthorityRelation/Form) là form tra cứu/gán ủy quyền theo nhân viên — trường txt_keyword + staffDuty + AuthorityList."
    />
  );
}
