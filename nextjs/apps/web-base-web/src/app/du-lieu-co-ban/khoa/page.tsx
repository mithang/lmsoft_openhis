import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const metadata: Metadata = {
  title: 'Khoa | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Khoa (GetsysDepartList) — 17 dòng thật sau khi BFF lọc theo tổ chức hiện tại
 * (probe thô trả 18 = 17 org demo + 1 org khác; BFF lọc bỏ dòng org khác).
 * Cột thật: code / name / py. dot-1410: không hiện cột organizeId (GUID,
 * mọi dòng cùng tổ chức của phiên). BFF đã lọc theo tổ chức hiện tại
 * (endpoint gốc trả toàn bộ khoa zt=1, BFF chỉ giữ dòng thuộc org của phiên đăng nhập).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Khoa"
      intro={
        <>
          Danh sách khoa/phòng của tổ chức hiện tại (đã lọc theo tổ chức của phiên đăng nhập).
          Dữ liệu thật từ hệ thống gốc.
        </>
      }
    >
      <CatalogClient
        slug="khoa"
        testId="khoa"
        caption="Danh sách khoa"
        searchKeys={['name', 'code', 'py']}
        searchPlaceholder="Tìm kiếm khoa (tên / mã / mã vần)"
        columns={[
          { key: 'code', header: 'Mã khoa', mono: true },
          { key: 'name', header: 'Tên khoa' },
          { key: 'py', header: 'Mã vần', mono: true },
        ]}
        rowKeyFields={['id']}
        source="Dữ liệu thật từ hệ thống gốc, đã lọc theo tổ chức của phiên đăng nhập."
      />
      <BaseCrudClient config={{ title: "Quản trị khoa/phòng", description: "Đọc/ghi dữ liệu thật, đúng thao tác của hệ thống gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Department_GetTreeGridJson', idField: 'Id', fields: [{ name: 'Name', label: 'Tên khoa/phòng' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'Code', label: 'Mã khoa' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'Name' }, { name: 'ParentId', label: 'Khoa cha', type: 'select', parentTree: { action: 'Department_GetTreeSelectJson', params: { treeidFieldName: 'Id' } } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }], valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Nội trú' } }, { name: 'OrganizeName', label: 'Cơ sở', hideInForm: true }, { name: 'gjksmc', label: 'Khoa BHYT', hideInForm: true }, { name: 'ybksbm', label: 'Mã khoa quốc gia', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'Occupation' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'UploadYB', label: 'Tải lên BHYT', hideInForm: true, valueLabels: { '1': 'Đã tải lên', '0': 'Chưa tải lên', '': 'Chưa tải lên' } }, { name: 'RevokeYB', label: 'Thu hồi khỏi BHYT', hideInForm: true, valueLabels: { '1': 'Đã thu hồi', '0': 'Chưa thu hồi', '': 'Chưa thu hồi' } }, { name: 'yjbz', label: 'Cờ kỹ thuật y tế', type: 'checkbox', hideInTable: true }, { name: 'zxks', label: 'Khoa thực hiện', type: 'checkbox', hideInTable: true }, { name: 'zlks', label: 'Khoa chẩn trị', type: 'checkbox', hideInTable: true }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Department_GetFormJson', submitAction: 'Department_SubmitForm', rowActions: [{ label: 'Cập nhật trạng thái tải BHYT', action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB', label: 'Đã tải lên BHYT (1 = đã tải, 0 = chưa)', allowedValues: ['0', '1'] } }] }} />
    </CatalogPageShell>
  );
}
