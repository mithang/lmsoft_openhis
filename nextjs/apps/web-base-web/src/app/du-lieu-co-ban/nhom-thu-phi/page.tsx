import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';
import { DLLB_LABELS } from '@/lib/code-labels';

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
      <BaseCrudClient config={{ title: "Quản trị nhóm thu phí", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'ChargeCategory_GetTreeGridJson', idField: 'dlId', fields: [{ name: 'dlCode', label: 'Mã phân loại' , required: true}, { name: 'dlmc', label: 'Tên phân loại' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'ParentId', label: 'Phân loại cha', type: 'select', parentTree: { action: 'ChargeCategory_GetTreeSelectJson', params: { treeidFieldName: 'dlId' } } }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'ChargeCategory_GetFormJson', submitAction: 'ChargeCategory_SubmitForm', rowActions: [{ label: 'Đổi trạng thái', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId' }, promptField: { name: 'zt', label: 'Trạng thái mới (1 hoặc 0)', allowedValues: ['0', '1'] } }] }} />
    </CatalogPageShell>
  );
}
