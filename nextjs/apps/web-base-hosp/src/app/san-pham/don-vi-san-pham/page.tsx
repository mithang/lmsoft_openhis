import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ProductUnitSelectClient } from './ProductUnitSelectClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Đơn vị sản phẩm | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Đơn vị sản phẩm (ProductUnit) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. dot-2600 review101 X-02:
 * placeholder name "Vui lòng nhập tên" nguyên văn ProductUnit/Form
 * gốc, remark gốc không thuộc tính placeholder nên rỗng (keyword
 * Index "Tên" đã đúng). Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn vị sản phẩm</h1>
      <BaseCrudClient config={{ title: "Đơn vị sản phẩm", keywordPlaceholder: 'Tên', description: "Đơn vị sản phẩm: danh mục đơn vị tính của sản phẩm. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductUnit_GetUnitGridJson', idField: 'Id', fields: [{ name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductUnit_GetFormJson', submitAction: 'ProductUnit_SubmitForm', deleteAction: 'ProductUnit_DeleteForm' }} />
      <ProductUnitSelectClient />
    </Shell>
  );
}
