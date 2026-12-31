import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { DLLB_LABELS } from '@/lib/code-labels';

export const metadata: Metadata = {
  title: 'Nhóm thu phí | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Nhóm thu phí (GetsysMajorClassList) — 57 dòng thật qua BaseAPI POST api/organize/GetsysMajorClassList.
 * Cột thật: dlCode / dlmc / py / dllb.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Nhóm thu phí"
      intro={
        <>
          Danh sách 57 nhóm thu phí lớn (phí xét nghiệm, phí khám…) — dùng khi phân loại khoản thu. Dữ liệu
          thật qua hệ thống gốc.
        </>
      }
    >
      <CatalogClient
        slug="nhom-thu-phi"
        testId="nhom-thu-phi"
        caption="Danh sách nhóm thu phí"
        searchKeys={['dlmc', 'dlCode', 'py']}
        searchPlaceholder="Tìm kiếm nhóm thu phí (tên / mã / mã vần)"
        columns={[
          { key: 'dlCode', header: 'Mã nhóm', mono: true },
          { key: 'dlmc', header: 'Tên nhóm thu phí' },
          { key: 'py', header: 'Mã vần', mono: true },
          { key: 'dllb', header: 'Loại nhóm lớn', valueLabels: DLLB_LABELS },
        ]}
        rowKeyFields={['dlId']}
        source="Dữ liệu thật từ hệ thống gốc."
      />
      <BaseCrudClient config={{ title: "Quản trị nhóm thu phí", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ChargeCategory_GetTreeGridJson', idField: 'dlId', keywordPlaceholder: 'Tên', searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }], fields: [{ name: 'dlCode', label: 'Mã phân loại' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'dlmc', label: 'Tên phân loại' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'dlmc' }, { name: 'ParentId', label: 'Phân loại cha', type: 'select', parentTree: { action: 'ChargeCategory_GetTreeSelectJson', params: { treeidFieldName: 'dlId' } } }, { name: 'dllb', label: 'Loại nhóm lớn', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc' }, { value: '2', label: 'Hạng mục điều trị' }, { value: '3', label: 'Hạng mục không điều trị' }], valueLabels: { '1': 'Thuốc', '2': 'Hạng mục điều trị', '3': 'Hạng mục không điều trị' } }, { name: 'fjCode', label: 'Phân loại sở thuộc', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1001', label: 'Phí thuốc' }, { value: '1002', label: 'Phí khám' }, { value: '1003', label: 'Phí xét nghiệm' }, { value: '1004', label: 'Phí điều trị' }, { value: '1005', label: 'Phí giường bệnh' }, { value: '1006', label: 'Phí vật tư' }, { value: '1007', label: 'Phí gây mê' }] }, { name: 'fjmc', label: 'Phân loại sở thuộc', hideInForm: true }, { name: 'mzprintreportcode', label: 'Nhóm lớn báo cáo ngoại trú', type: 'select', hideInTable: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'mzprintbillcode', label: 'Nhóm lớn quyết toán ngoại trú', type: 'select', hideInTable: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'reportdlcode', label: 'Nhóm lớn báo cáo chung', type: 'select', hideInTable: true, codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true } }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }], valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Nội trú' } }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'sn', label: 'Thuế suất', type: 'number', step: 'any', valueLabels: { '': '0' }, placeholder: 'Giữ tối đa 4 chữ số thập phân' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ChargeCategory_GetFormJson', submitAction: 'ChargeCategory_SubmitForm', rowActions: [{ label: 'Đổi trạng thái', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId' }, promptField: { name: 'zt', label: 'Trạng thái mới (1 hoặc 0)', allowedValues: ['0', '1'] } }] }} />
    </CatalogPageShell>
  );
}
