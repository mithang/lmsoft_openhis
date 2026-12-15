import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn thuốc điện tử (SysMedicineElectronicPrescription) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn thuốc điện tử</h1>
      <BaseCrudClient config={{ title: "Đơn thuốc điện tử", description: "Đơn thuốc điện tử (SysMedicineElectronicPrescription): tra cứu đơn thuốc điện tử theo mã thuốc/quốc gia. Dữ liệu thật qua BaseController (SysMedicineElectronicPrescription) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicineElectronicPrescription_GetGridJson', idField: 'Id', fields: [{ name: 'medListCodg', label: 'Mã thuốc BHYT' }, { name: 'natDrugNo', label: 'Mã thuốc quốc gia' }, { name: 'genname', label: 'Tên gốc' }, { name: 'prodname', label: 'Tên sản phẩm' }], note: "Controller gốc chỉ đọc (Index + GetGridJson) — không có thêm/sửa/xóa để mở." }} />
    </Shell>
  );
}
