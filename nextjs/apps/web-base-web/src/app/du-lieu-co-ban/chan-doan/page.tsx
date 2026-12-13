import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chẩn đoán hệ thống (SysDiagnosis/Index + Form).
 * Dữ liệu gốc: SysDiagnosis/GetGridJson + GetFormJson + SubmitForm → ISysDiagnosisRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Chẩn đoán hệ thống"
      intro="Chẩn đoán hệ thống (SysDiagnosis): mã chẩn đoán + ICD-10 + tên + loại."
      controller="SysDiagnosis"
      kind="BLOCKED-NO-API"
      endpoint="SysDiagnosis/GetGridJson + GetFormJson + SubmitForm → ISysDiagnosisRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'zdCode', label: 'Mã chẩn đoán', placeholder: 'Mã duy nhất' },
          { name: 'zdmc', label: 'Tên chẩn đoán', placeholder: 'Tên hiển thị' },
          { name: 'zdlx', label: 'Loại chẩn đoán', placeholder: 'Mã loại' },
          { name: 'icd10', label: 'Mã ICD-10', placeholder: 'VD: J06.9' },
          { name: 'icd10fjm', label: 'Mã vần ICD-10', placeholder: 'Mã vần' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'wb', label: 'Mã ngũ bút', placeholder: 'Mã Wubi' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu chẩn đoán"
      gridCaption="Danh sách chẩn đoán hệ thống"
    />
  );
}
