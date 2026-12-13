import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cách dùng thuốc (SysMedicineUsage/Index + Form).
 * Dữ liệu gốc: SysMedicineUsage/GetGridJson + GetFormJson + SubmitForm + DeleteForm → ISysMedicineUsageRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cách dùng thuốc"
      intro="Cách dùng thuốc (SysMedicineUsage): uống, tiêm, bôi... Lưu ý: danh sách THẬT đã hiển thị ở trang chủ qua BaseAPI GetMediUsageList (AllowAnonymous); bảng quản trị ở đây (thêm/sửa/xóa) vẫn chặn vì ghi qua repo Base Web."
      controller="SysMedicineUsage"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineUsage/GetGridJson + GetFormJson + SubmitForm + DeleteForm → ISysMedicineUsageRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'yfCode', label: 'Mã cách dùng', placeholder: 'Mã duy nhất' },
          { name: 'yfmc', label: 'Tên cách dùng', placeholder: 'VD: Uống' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu cách dùng thuốc"
      gridCaption="Danh sách cách dùng thuốc (quản trị)"
    />
  );
}
