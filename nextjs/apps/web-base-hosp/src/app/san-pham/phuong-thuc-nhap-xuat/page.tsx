import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Phương thức nhập/xuất | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Phương thức nhập/xuất (ProductCrkfs) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. dot-2449 review49: nhãn crkbz
 * "Cờ xuất/nhập kho" + zt "Hiệu lực" đúng Index/Form gốc, crkbz
 * required như dấu * form gốc. dot-2600 review101 X-02: placeholder
 * crkfsmc "Vui lòng nhập tên" nguyên văn ProductCrkfs/Form gốc
 * (keyword Index "Tên" đã đúng). Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phương thức nhập/xuất</h1>
      <BaseCrudClient config={{ title: "Phương thức nhập/xuất", keywordPlaceholder: 'Tên', description: "Phương thức nhập/xuất sản phẩm: danh mục phương thức nhập/xuất kho sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductCrkfs_GetCrkfsGridJson', idField: 'Id', fields: [{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductCrkfs_GetFormJson', submitAction: 'ProductCrkfs_SubmitForm', deleteAction: 'ProductCrkfs_DeleteForm' }} />
    </Shell>
  );
}
