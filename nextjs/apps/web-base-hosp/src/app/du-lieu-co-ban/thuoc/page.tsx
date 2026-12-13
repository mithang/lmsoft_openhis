import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Thuốc (danh mục) (SysMedicine).
 * Dữ liệu gốc: SysMedicine/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Thuốc (danh mục)"
      intro="Danh mục thuốc (SysMedicine): tra cứu thuốc, thông tin nổi (giá/BHYT), ủy quyền khoa dược và cách dùng. YibaoUploadApi tải BHYT là HARD-BAN — không bao giờ gọi như probe."
      controller="SysMedicine"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicine/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Thêm thuốc"
      gridCaption="Danh sách thuốc"
      formNote="Controller gốc không có Form.cshtml — chỉ có SysMedicineAdd (trang thêm thuốc riêng, không dùng name=/id= nên không trích được tên trường) + các action tra cứu/lấy giá/dược."
    />
  );
}
