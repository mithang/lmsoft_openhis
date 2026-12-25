import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phân loại phí phục hồi | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí phục hồi (RehabChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2579 review94 slice1 (A428 Index): lưới đúng Index gốc
 * Mã/Tên/Mã đầu chữ/Hiệu lực/audit/Thứ tự cuối, form giữ
 * Tên/Mã/Mã đầu chữ/px/zt đúng Form gốc bằng field cột-only/
 * form-only (tiền lệ dot-2502/2503); Form gốc không thuộc tính
 * placeholder nên placeholder rỗng thay trùng nhãn mặc định.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phân loại phí phục hồi</h1>
      <BaseCrudClient config={{ title: "Phân loại phí phục hồi", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Phân loại phí phục hồi chức năng: danh mục phân loại phí phục hồi. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'RehabChargeClassification_GetRehabChargeClassificationList', idField: 'sfflId', fields: [{ name: 'Code', label: 'Mã', hideInForm: true }, { name: 'Name', label: 'Tên', required: true, placeholder: '' }, { name: 'Code', label: 'Mã', required: true, hideInTable: true, placeholder: '' }, { name: 'py', label: 'Mã đầu chữ' , required: true, placeholder: ''}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }, { name: 'px', label: 'Thứ tự', hideInForm: true }], formAction: 'RehabChargeClassification_GetFormJson', submitAction: 'RehabChargeClassification_SubmitForm', deleteAction: 'RehabChargeClassification_DeleteForm' }} />
    </Shell>
  );
}
