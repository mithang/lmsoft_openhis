import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Danh mục phân loại phí | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Danh mục phân loại phí (SysChargeClassification) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục phân loại phí</h1>
      <BaseCrudClient config={{ title: "Danh mục phân loại phí", keywordPlaceholder: 'Tên phân loại/Mã phân loại', description: "Danh mục phân loại phí: bảng phân loại phí theo cơ sở. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysChargeClassification_GetTreeGridJson', idField: 'flId', fields: [{ name: 'flCode', label: 'Mã phân loại', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'flmc', label: 'Tên phân loại', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ParentId', label: 'Phân loại cấp trên', type: 'select', hideInTable: true, optionsAction: 'SysChargeClassification_GetTreeSelectJson', optionsParams: { treeidFieldName: 'Id' } }, { name: 'py', label: 'Pinyin', placeholder: '', hideInTable: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Sửa người dùng', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }], formAction: 'SysChargeClassification_GetFormJson', submitAction: 'SysChargeClassification_SubmitForm' }} />
    </Shell>
  );
}
