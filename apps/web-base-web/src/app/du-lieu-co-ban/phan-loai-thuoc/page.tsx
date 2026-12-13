import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại thuốc (SysMedicineClassification/Index + Form).
 * Dữ liệu gốc: SysMedicineClassification/GetGridJson + GetFormJson + submitForm → ISysMedicineClassificationRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân loại thuốc"
      intro="Phân loại thuốc (SysMedicineClassification): nhóm thuốc theo tác dụng/nhóm điều trị."
      controller="SysMedicineClassification"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineClassification/GetGridJson + GetFormJson + submitForm → ISysMedicineClassificationRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'ypflCode', label: 'Mã phân loại', placeholder: 'Mã duy nhất' },
          { name: 'ypflmc', label: 'Tên phân loại', placeholder: 'Tên hiển thị' },
          { name: 'bz', label: 'Ghi chú', placeholder: 'Ghi chú' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu phân loại thuốc"
      gridCaption="Danh sách phân loại thuốc"
    />
  );
}
