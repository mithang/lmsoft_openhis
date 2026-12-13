import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí (SysChargeItem).
 * Dữ liệu gốc: SysChargeItem/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Hạng mục phí"
      intro="Hạng mục phí (SysChargeItem): danh mục hạng mục thu phí + đơn giá + tỷ lệ tự trả. YibaoUploadApi tải BHYT là HARD-BAN — không bao giờ gọi như probe."
      controller="SysChargeItem"
      kind="BLOCKED-NO-API"
      endpoint="SysChargeItem/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "sfxmmc", label: "Tên hạng mục", placeholder: "Tên hạng mục" },
          { name: "sfxmCode", label: "Mã hạng mục", placeholder: "Mã hạng mục" },
          { name: "trSSDJ", label: "Đơn giá", placeholder: "Đơn giá" },
          { name: "py", label: "Mã vần", placeholder: "Mã vần" },
          { name: "ssdj", label: "Đơn giá chuẩn", placeholder: "Đơn giá chuẩn" },
          { name: "zfbl", label: "Tỷ lệ tự trả", placeholder: "Tỷ lệ tự trả" },
          { name: "dj", label: "Đơn giá", placeholder: "Đơn giá" },
          { name: "dw", label: "Đơn vị", placeholder: "Đơn vị" },
          { name: "dwjls", label: "Số lượng đơn vị", placeholder: "Số lượng đơn vị" },
          { name: "sfdlCode", label: "Mã phân loại phí", placeholder: "Mã phân loại phí" }]}
      submitLabel="Lưu hạng mục phí"
      gridCaption="Danh sách hạng mục phí"
    />
  );
}
