import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { WardHeadSelectClient } from './WardHeadSelectClient';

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
      <BaseCrudClient config={{ title: "Khu / Buồng bệnh", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Buồng bệnh: danh mục khu bệnh + mã khoa trưởng/y tá trưởng. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Ward_GetGridJson', idField: 'bqId', fields: [{ name: 'bqmc', label: 'Tên khu' , required: true}, { name: 'bqCode', label: 'Mã khu' , required: true}, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'kzr_gh', label: 'Mã trưởng khoa' }, { name: 'hsz_gh', label: 'Mã y tá trưởng' }, { name: 'kfzlsz_gh', label: 'Mã trưởng kỹ thuật viên phục hồi chức năng' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Ward_GetFormJson', submitAction: 'Ward_SubmitForm' }} />
      <WardHeadSelectClient />
    </Shell>
  );
}
