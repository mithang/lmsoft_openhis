import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Cấu hình toàn cục | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Cấu hình toàn cục (SysGlobalConfig) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu hình toàn cục</h1>
      <BaseCrudClient config={{ title: "Cấu hình toàn cục", keywordPlaceholder: 'Tên/Mã', description: "Cấu hình toàn cục: các tham số cấu hình hệ thống theo mã. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysGlobalConfig_GetGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'Value', label: 'Giá trị', required: true, placeholder: 'Vui lòng nhập giá trị' }, { name: 'Memo', label: 'Mô tả', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysGlobalConfig_GetFormJson', submitAction: 'SysGlobalConfig_SubmitForm', note: "Cấu hình toàn cục là ghi nhạy cảm — chỉ tài khoản quản trị nên sửa." }} />
    </Shell>
  );
}
