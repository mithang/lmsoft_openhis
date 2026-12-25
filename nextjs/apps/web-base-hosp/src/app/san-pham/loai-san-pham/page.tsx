import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Loại sản phẩm | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Loại sản phẩm (ProductType) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2395 A142: ô Cấp trên là select cây ProductType_GetPatientTreeSelectJson
 * (chỉ loại zt=1, Node id/text) như ProductType/Form gốc bindSelect parentId
 * + option rỗng "==Vui lòng chọn=="; trước đây là ô text nhập GUID tay và
 * hiện cột bảng mà grid gốc không có.
 * dot-2448 review48 A417/A418: nhãn zt "Hiệu lực" đúng Index/Form
 * gốc (trước "Trạng thái"); BFF ép Tên loại bắt buộc + chặn
 * tự-làm-cha/px/zt lệch (product-type-submit.ts), lưới TreeRow +
 * select Node typed fail-closed (base-api.ts).
 * dot-2600 review101 X-02: placeholder name "Vui lòng nhập tên" +
 * px "Vui lòng nhập thứ tự" nguyên văn ProductType/Form gốc,
 * remark gốc không thuộc tính placeholder nên placeholder rỗng
 * (keyword Index "Tên" đã đúng). dot-2609 review104 X-02: px chỉ
 * là ô Form gốc, treeGrid Index không cột px nên hideInTable
 * (vẫn ở form/payload như parentId) — gỡ residual review101.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Loại sản phẩm</h1>
      <BaseCrudClient config={{ title: "Loại sản phẩm", keywordPlaceholder: 'Tên', description: "Loại sản phẩm: cây loại sản phẩm dùng chung. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ProductType_GetTypeGridJson', idField: 'Id', fields: [{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'ProductType_GetPatientTreeSelectJson', hideInTable: true }, { name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'remark', label: 'Ghi chú', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự', hideInTable: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ProductType_GetFormJson', submitAction: 'ProductType_SubmitForm', deleteAction: 'ProductType_DeleteForm' }} />
    </Shell>
  );
}
