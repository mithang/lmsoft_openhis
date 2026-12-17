import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khu / Buồng bệnh (Ward) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khu / Buồng bệnh</h1>
      <BaseCrudClient config={{ title: "Khu / Buồng bệnh", description: "Khu / buồng bệnh (SysWard): danh mục khu bệnh + mã khoa trưởng/y tá trưởng. Dữ liệu thật qua BaseController (Ward) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'Ward_GetGridJson', idField: 'bqId', fields: [{ name: 'bqmc', label: 'Tên khu' , required: true}, { name: 'bqCode', label: 'Mã khu' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'kzr_gh', label: 'Mã khoa trưởng' }, { name: 'hsz_gh', label: 'Mã y tá trưởng' }, { name: 'kfzlsz_gh', label: 'Mã trưởng khoa' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'Ward_GetFormJson', submitAction: 'Ward_SubmitForm' }} />
    </Shell>
  );
}
