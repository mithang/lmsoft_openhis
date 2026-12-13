import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn vị thuốc (SysMedicineUnit/Index + Form).
 * Dữ liệu gốc: SysMedicineUnit/GetGridJson + GetFormJson + SubmitForm → ISysMedicineUnitRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đơn vị thuốc"
      intro="Đơn vị tính của thuốc (SysMedicineUnit): viên, gói, lọ... Mã + tên + thứ tự."
      controller="SysMedicineUnit"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineUnit/GetGridJson + GetFormJson + SubmitForm → ISysMedicineUnitRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'ypdwCode', label: 'Mã đơn vị', placeholder: 'Mã duy nhất' },
          { name: 'ypdwmc', label: 'Tên đơn vị', placeholder: 'VD: Viên' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu đơn vị thuốc"
      gridCaption="Danh sách đơn vị thuốc"
    />
  );
}
