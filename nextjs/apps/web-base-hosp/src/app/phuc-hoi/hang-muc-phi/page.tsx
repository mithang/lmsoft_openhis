import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí phục hồi (RehabChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hạng mục phí phục hồi</h1>
      <BaseCrudClient config={{ title: "Hạng mục phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Hạng mục phí phục hồi: danh mục hạng mục thu phí phục hồi + liên hệ phân loại phí hệ thống. Bảng dữ liệu thiếu — không có dữ liệu nguồn, không tự tạo bảng. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeItem_GetRehabChargeItemList', idField: 'sfxmId', fields: [{ name: 'Name', label: 'Tên hạng mục' , required: true}, { name: 'Code', label: 'Mã hạng mục' , required: true}, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'sfflCode', label: 'Phân loại', type: 'select', required: true, optionsAction: 'RehabChargeItem_GetsfflBindSelect' }, { name: 'sfflName', label: 'Tên phân loại phí', hideInForm: true }, { name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'RehabChargeItem_GetFormJson', submitAction: 'RehabChargeItem_SubmitForm', deleteAction: 'RehabChargeItem_DeleteForm' }} />
    </Shell>
  );
}
