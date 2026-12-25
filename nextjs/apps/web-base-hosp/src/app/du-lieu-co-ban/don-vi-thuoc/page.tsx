import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Đơn vị thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Đơn vị thuốc (SysMedicineUnit) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn vị thuốc</h1>
      <BaseCrudClient config={{ title: "Đơn vị thuốc", keywordPlaceholder: 'Tên/Mã', description: "Đơn vị thuốc: danh mục đơn vị tính của thuốc. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineUnit_GetGridJson', idField: 'ypdwId', fields: [{ name: 'ypdwmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ypdwCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineUnit_GetFormJson', submitAction: 'SysMedicineUnit_SubmitForm' }} />
    </Shell>
  );
}
