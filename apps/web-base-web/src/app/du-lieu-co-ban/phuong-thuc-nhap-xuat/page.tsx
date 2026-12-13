import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất thuốc (SysMedicineStorageIOMode/Index + Form).
 * Dữ liệu gốc: SysMedicineStorageIOMode/GetGridJson + GetFormJson + SubmitForm → ISysMedicineStorageIOModeRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phương thức nhập/xuất thuốc"
      intro="Phương thức nhập/xuất kho thuốc (SysMedicineStorageIOMode): mã + tên + cờ nhập/xuất."
      controller="SysMedicineStorageIOMode"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineStorageIOMode/GetGridJson + GetFormJson + SubmitForm → ISysMedicineStorageIOModeRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'crkfsCode', label: 'Mã phương thức', placeholder: 'Mã duy nhất' },
          { name: 'crkfsmc', label: 'Tên phương thức', placeholder: 'Tên hiển thị' },
          { name: 'crkbz', label: 'Cờ nhập/xuất', placeholder: 'VD: 1 = nhập, 2 = xuất' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu phương thức"
      gridCaption="Danh sách phương thức nhập/xuất thuốc"
    />
  );
}
