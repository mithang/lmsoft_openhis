import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Ủy quyền thuốc | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Ủy quyền thuốc (SysMedicineAuthority) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ủy quyền thuốc</h1>
      <BaseCrudClient config={{ title: "Ủy quyền thuốc", keywordPlaceholder: 'Mã quyền/Tên quyền', description: "Ủy quyền thuốc: danh mục ủy quyền dùng thuốc theo thuộc tính/phân loại/khoa. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicineAuthority_GetGridJson', idField: 'qxId', fields: [{ name: 'qxCode', label: 'Mã quyền', placeholder: 'Vui lòng nhập mã' , required: true}, { name: 'qxmc', label: 'Tên quyền', placeholder: '', required: true }, { name: 'rel_lxcode', label: 'Loại', type: 'select', required: true, hideInTable: true, defaultValue: '1', options: [{ value: '1', label: 'Thuốc đặc biệt' }, { value: '2', label: 'Nhóm thu phí lớn' }, { value: '3', label: 'Kháng sinh' }] }, { name: 'rel_lxname', label: 'Loại', hideInForm: true }, { name: 'ypsxCode', label: 'Thuốc đặc biệt', type: 'select', required: true, hideInTable: true, defaultValue: '9', showWhen: { field: 'rel_lxcode', equals: '1' }, preloadFrom: 'rel_value', submitAsEntity: 'rel_value', submitDerived: { rel_lxywcode: 'tsypbz', rel_lxywdesc: 'Thuốc đặc biệt' }, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '9', label: 'Thuốc gây mê' }, { value: '4', label: 'Thuốc độc' }, { value: '5', label: 'Thuốc hướng thần loại 1' }, { value: '6', label: 'Thuốc hướng thần loại 2' }] }, { name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', required: true, hideInTable: true, showWhen: { field: 'rel_lxcode', equals: '2' }, preloadFrom: 'rel_value', submitAsEntity: 'rel_value', submitDerived: { rel_lxywcode: 'sfdlCode', rel_lxywdesc: 'Nhóm thu phí lớn' }, optionsAction: 'ChargeCategory_GetTreeSelectJson' }, { name: 'kssCode', label: 'Kháng sinh', type: 'select', required: true, hideInTable: true, defaultValue: '0', showWhen: { field: 'rel_lxcode', equals: '3' }, preloadFrom: 'rel_value', submitAsEntity: 'rel_value', submitDerived: { rel_lxywcode: 'kssCode', rel_lxywdesc: 'Kháng sinh' }, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Thuốc dùng không hạn chế' }, { value: '1', label: 'Thuốc dùng hạn chế' }, { value: '2', label: 'Thuốc sử dụng đặc biệt' }] }, { name: 'rel_value', label: 'Giá trị liên hệ', hideInForm: true, hideInTable: true }, { name: 'rel_name', label: 'Nội dung quyền', hideInForm: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysMedicineAuthority_GetFormJson', submitAction: 'SysMedicineAuthority_SubmitForm' }} />
    </Shell>
  );
}
