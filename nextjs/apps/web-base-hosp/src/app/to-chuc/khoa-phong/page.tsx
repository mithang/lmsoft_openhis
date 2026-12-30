import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '@/components/CatalogClient';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
import { DeptWardClient } from './DeptWardClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Khoa / Phòng | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Khoa / Phòng (GetsysDepartList) — 17 dòng thật sau khi BFF lọc theo tổ chức hiện tại
 * (probe thô trả 18 = 17 org demo + 1 org khác; BFF lọc bỏ dòng org khác).
 * Cột thật: code / name / py (+ organizeId). Viết lại từ trang stub BLOCKED-NO-API
 * (dot-112 #124, bằng app-token His.NextJS → HIS.BaseAPI).
 * 
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="khoa-phong"
        description="Danh sách khoa/phòng của tổ chức hiện tại, đã lọc theo tổ chức của phiên đăng nhập. Dữ liệu thật từ hệ thống gốc, hiển thị đúng tên gốc trả về; quản trị khoa/phòng và liên kết khu bệnh ở các mục bên dưới."
        chips={['Theo tổ chức hiện tại', 'Dữ liệu thật từ hệ thống gốc', 'Liên kết khu bệnh']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Khoa / Phòng</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <div className="mt-4">
        <CatalogClient
          slug="khoa"
          testId="khoa"
          caption="Danh sách khoa/phòng"
          searchKeys={['name', 'code', 'py']}
          searchPlaceholder="Tìm kiếm khoa (tên / mã / mã vần)"
          columns={[
            { key: 'code', header: 'Mã khoa', mono: true },
            { key: 'name', header: 'Tên khoa' },
            { key: 'py', header: 'Mã đầu chữ', mono: true },
            { key: 'ybksbm', header: 'Mã khoa BHYT', mono: true },
            { key: 'organizeId', header: 'Tổ chức', mono: true },
          ]}
          rowKeyFields={['id']}
          source="Dữ liệu thật từ hệ thống gốc, đã lọc theo tổ chức của phiên đăng nhập."
        />
      </div>
      <BaseCrudClient config={{ title: "Quản trị khoa/phòng", keywordPlaceholder: 'Tên/Mã', description: "Đọc/ghi dữ liệu thật, đúng thao tác của hệ thống gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Department_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên khoa/phòng', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'Code', label: 'Mã khoa', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'ybksbm', label: 'Mã khoa quốc gia', suggestionsAction: 'ItemsData_GetSelectJson', optionsParams: { code: 'Occupation' } }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'ParentId', label: 'Khoa cha', type: 'select', optionsAction: 'Department_GetTreeSelectJson', optionsParams: { treeidFieldName: 'Id' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'OrganizeName', label: 'Cơ sở', hideInForm: true }, { name: 'gjksmc', label: 'Khoa BHYT', hideInForm: true }, { name: 'yjbz', label: 'Cờ kỹ thuật y tế', type: 'checkbox', defaultValue: '0', hideInTable: true }, { name: 'zxks', label: 'Khoa thực hiện', type: 'checkbox', defaultValue: '0', hideInTable: true }, { name: 'zlks', label: 'Khoa chẩn trị', type: 'checkbox', defaultValue: '0', hideInTable: true }, { name: 'UploadYB', label: 'Tải lên BHYT', hideInForm: true }, { name: 'RevokeYB', label: 'Thu hồi khỏi BHYT', hideInForm: true }, { name: 'zt', label: 'Hiệu lực' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Department_GetFormJson', submitAction: 'Department_SubmitForm', rowActions: [{ label: 'Cập nhật trạng thái tải BHYT', action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB', label: 'Đã tải lên BHYT (1 = đã tải, 0 = chưa)', allowedValues: ['0', '1'] } }] }} />
      {/* dot-2392 A058/A060/A062: modal WardInfo gốc (btn_wards) — chọn khoa,
          checkbox khu bệnh đang liên kết, lưu UpdateDeptWard qua form. */}
      <DeptWardClient />
    </div>
    </Shell>
  );
}
