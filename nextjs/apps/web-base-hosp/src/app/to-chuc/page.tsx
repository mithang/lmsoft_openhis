import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { OrganizeLookup } from './OrganizeLookup';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from './ToChucPremium';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quản lý tổ chức | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Quản lý tổ chức (Organize) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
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
        icon="to-chuc"
        description="Cây cơ sở khám chữa bệnh và thông tin từng cơ sở trong hệ thống. Bấm Chi tiết để xem chỉ-đọc từng cơ sở; lưới tra cứu cơ sở ở cuối trang là phạm vi khác với cây tổ chức nên tổng số có thể khác nhau."
        chips={['Dữ liệu thật từ hệ thống gốc', 'Cây tổ chức', 'Tra cứu cơ sở']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Quản lý tổ chức</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <BaseCrudClient config={{ title: "Quản lý tổ chức", keywordPlaceholder: 'Tên/Mã', description: "Tổ chức cơ sở khám chữa bệnh: cây cơ sở + thông tin từng cơ sở. Bấm Chi tiết để xem chỉ-đọc từng cơ sở; hệ thống gốc còn có trang ứng dụng của cơ sở. Cây tổ chức phía trên và lưới tra cứu cơ sở phía dưới là hai phạm vi khác nhau nên tổng số của chúng khác nhau. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'Organize_GetTreeGridJson', detailsReadonly: true, detailsFields: ['ParentId', 'Name', 'ShortName', 'Code', 'CategoryCode', 'Email', 'TelePhone', 'WeChat', 'Fax', 'px', 'zt', 'Address', 'Description', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'], detailsLabels: { ParentId: 'Cấp trên', Name: 'Tên', Code: 'Mã', CategoryCode: 'Phân loại', LastModifierCode: 'Người sửa', LastModifyTime: 'Thời gian sửa' }, idField: 'Id', fields: [{ name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, optionsAction: 'Organize_GetChildTreeSelectJson' }, { name: 'Name', label: 'Tên cơ sở', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ShortName', label: 'Tên viết tắt', placeholder: '' }, { name: 'Code', label: 'Mã cơ sở', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'gjjgdm', label: 'Mã quốc gia' }, { name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, dictCode: 'OrganizeType' }, { name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }, { name: 'ybxzqhCode', label: 'Mã vùng BHYT' }, { name: 'ybxzqhName', label: 'Tên vùng BHYT' }, { name: 'Email', label: 'Email', type: 'email' }, { name: 'TelePhone', label: 'Điện thoại', required: true, placeholder: '' }, { name: 'Fax', label: 'Fax', placeholder: '' }, { name: 'WeChat', label: 'WeChat', placeholder: 'Vui lòng nhập số WeChat chính thức' }, { name: 'Address', label: 'Địa chỉ', required: true, placeholder: 'Vui lòng nhập địa chỉ' }, { name: 'Description', label: 'Giới thiệu', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Organize_GetFormJson', submitAction: 'Organize_SubmitForm', deleteAction: 'Organize_DeleteForm', editGateAllowEdit: true }} />
      <OrganizeLookup />
    </div>
    </Shell>
  );
}
