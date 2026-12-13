import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dạng bào chế thuốc (SysMedicineFormulation/Index + Form).
 * Dữ liệu gốc: SysMedicineFormulation/GetGridJson + GetFormJson + SubmitForm → ISysMedicineFormulationRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dạng bào chế thuốc"
      intro="Dạng bào chế của thuốc (SysMedicineFormulation): viên nén, dung dịch... Trang gốc .NET có thêm trang liên hệ dạng bào chế – cách dùng (CorrelationUsage)."
      controller="SysMedicineFormulation"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineFormulation/GetGridJson + GetFormJson + SubmitForm → ISysMedicineFormulationRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'jxCode', label: 'Mã dạng bào chế', placeholder: 'Mã duy nhất' },
          { name: 'jxmc', label: 'Tên dạng bào chế', placeholder: 'VD: Viên nén' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu dạng bào chế"
      gridCaption="Danh sách dạng bào chế thuốc"
    />
  );
}
