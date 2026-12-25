import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { WardHeadSelectClient } from './WardHeadSelectClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Khu / Buồng bệnh | Base HOSP',
};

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
      <BaseCrudClient config={{ title: "Khu / Buồng bệnh", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Buồng bệnh: danh mục khu bệnh + mã khoa trưởng/y tá trưởng. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Ward_GetGridJson', idField: 'bqId', fields: [{ name: 'bqmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'bqCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'kzr_gh', label: 'Trưởng khoa', placeholder: '' }, { name: 'hsz_gh', label: 'Y tá trưởng', placeholder: '' }, { name: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Ward_GetFormJson', submitAction: 'Ward_SubmitForm' }} />
      <WardHeadSelectClient />
    </Shell>
  );
}
