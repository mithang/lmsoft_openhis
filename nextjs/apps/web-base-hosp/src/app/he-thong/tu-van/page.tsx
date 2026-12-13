import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hội chẩn / Tư vấn (Consult).
 * Dữ liệu gốc: Consult/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Hội chẩn / Tư vấn"
      intro="Hội chẩn / tư vấn (SysConsult): hội chẩn chuyên gia + hội chẩn thường theo khoa."
      controller="Consult"
      kind="BLOCKED-NO-API"
      endpoint="Consult/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Tạo hội chẩn"
      gridCaption="Danh sách hội chẩn"
      formNote="Controller gốc có ExpertForm/NormalForm (hội chẩn chuyên gia/thường) nhưng không dùng name=/id= nên không trích được tên trường; các action tạo hội chẩn CreateExpertConsult/CreateNormalConsult đọc DB trực tiếp."
    />
  );
}
