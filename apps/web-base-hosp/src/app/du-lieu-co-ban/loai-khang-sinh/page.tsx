import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Loại kháng sinh (AntibioticType).
 * Dữ liệu gốc: AntibioticType/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Loại kháng sinh"
      intro="Loại kháng sinh (SysAntibioticType): tra cứu + cấu hình loại kháng sinh."
      controller="AntibioticType"
      kind="BLOCKED-NO-API"
      endpoint="AntibioticType/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Lưu loại kháng sinh"
      gridCaption="Danh sách loại kháng sinh"
      formNote="Trang gốc AntibioticTypeSettingForm không dùng name=/id= nên không trích được tên trường; controller có AntibioticTypeQuerry + submitForm_AntibioticType + DeleteData."
    />
  );
}
