import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phòng bệnh (SysWardRoom) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phòng bệnh</h1>
      <BaseCrudClient config={{ title: "Phòng bệnh", description: "Phòng bệnh (SysWardRoom): danh mục phòng trong khu + khoa phụ trách. Dữ liệu thật qua BaseController (SysWardRoom) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysWardRoom_GetGridJson', idField: 'Id', fields: [{ name: 'bqCode', label: 'Mã khu' , required: true}, { name: 'bfNo', label: 'Số phòng' , required: true}, { name: 'bfCode', label: 'Mã phòng' , required: true}, { name: 'ksCode', label: 'Mã khoa' }, { name: 'bz', label: 'Ghi chú', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysWardRoom_GetFormJson', submitAction: 'SysWardRoom_SubmitForm' }} />
    </Shell>
  );
}
