import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Menu chức năng | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Menu chức năng (Module) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="menu"
        description="Cây menu chức năng của hệ thống: địa chỉ URL, đích mở và biểu tượng từng mục. Đây là dữ liệu mà menu động của cổng đọc qua hệ thống gốc."
        chips={['Cây menu hệ thống', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Menu chức năng</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <BaseCrudClient config={{ title: "Menu chức năng", keywordPlaceholder: 'Tên', description: "Menu chức năng hệ thống: cây menu + URL, đích mở, biểu tượng. Đây là bảng dữ liệu mà menu động của HOSP đọc qua bản gốc. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Module_GetTreeGridJson', detailsReadonly: true, detailsFields: ['ParentId', 'Name', 'UrlAddress', 'Target', 'Icon', 'px', 'zt', 'Description', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'], detailsLabels: { ParentId: 'Cấp trên', Name: 'Tên', UrlAddress: 'Kết nối', Target: 'Mục tiêu', LastModifierCode: 'Người sửa', LastModifyTime: 'Thời gian sửa' }, idField: 'Id', fields: [{ name: 'ParentId', label: 'Menu cha', type: 'select', optionsAction: 'Module_GetTreeSelectJson' }, { name: 'Name', label: 'Tên menu' , required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'EnName', label: 'Tên tiếng Anh', placeholder: '' }, { name: 'UrlAddress', label: 'Địa chỉ URL', placeholder: '' }, { name: 'Target', label: 'Đích mở', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: 'expand', label: 'Không có trang' }, { value: 'iframe', label: 'Trang khung' }, { value: 'open', label: 'Trang bật lên' }, { value: 'blank', label: 'Cửa sổ mới' }] }, { name: 'OrganizeId', label: 'Chỉ cơ sở hiện tại không', hideInForm: true }, { name: 'Icon', label: 'Biểu tượng', placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'Description', label: 'Giới thiệu', type: 'textarea', placeholder: '' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Module_GetFormJson', submitAction: 'Module_SubmitForm', deleteAction: 'Module_DeleteForm' }} />
    </div>
    </Shell>
  );
}
