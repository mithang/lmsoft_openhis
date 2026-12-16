import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo hiểm y tế — hồ sơ đăng ký</h1>
      <p className="mt-1 text-sm text-slate-600">MedicalInsurance (KnowledgeBaseManage) gốc: hồ sơ BHYT (xt_ybbab) đọc/thêm/xóa mềm thật. Tích hợp BHYT GuiAn gốc stub — không giả lập, không upload.</p>
      <SettParityPanel sections={[
        { title: 'Hồ sơ BHYT', action: 'MedicalInsurance_SelectFilingList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã BN)'}],
          columns: [{ key: 'patId', label: 'Mã BN' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Mã hồ sơ' }, { key: 'ksrq', label: 'Từ ngày' }, { key: 'jsrq', label: 'Đến ngày' }, { key: 'zcs', label: 'Tổng lần' }, { key: 'sycs', label: 'Đã dùng' }], rowAction: { label: 'Xóa hồ sơ', action: 'MedicalInsurance_DeleteForm', paramKey: 'id', rowKey: 'id', confirm: 'Xóa hồ sơ BHYT này?' } },
        { title: 'Đăng ký hồ sơ BHYT', action: 'MedicalInsurance_SubmitForm',
          fields: [{ name: 'patId', label: 'Mã BN (patId)' , required: true}, { name: 'ksrq', label: 'Từ ngày', type: 'date' , required: true}, { name: 'jsrq', label: 'Đến ngày', type: 'date' , required: true}, { name: 'blh', label: 'Mã hồ sơ (blh)', required: true }, { name: 'zcs', label: 'Tổng lần (zcs)', type: 'number', required: true }, { name: 'sycs', label: 'Đã dùng (sycs)', type: 'number', required: true }],
          columns: [{ key: 'patId', label: 'Mã BN' }], submitLabel: 'Đăng ký', confirm: 'Đăng ký hồ sơ BHYT?' },
        { title: 'Loại bệnh nhân theo loại BHYT', action: 'HospiterRes_GetBrxzbyxzlx', autoLoad: true,
          fields: [{ name: 'insutype', label: 'Loại BHYT (insutype)' }],
          columns: [{ key: 'brxz', label: 'Mã loại BN' }, { key: 'brxzmc', label: 'Tên loại' }, { key: 'insutype', label: 'Loại BHYT' }] },
        { title: 'Danh mục BHYT đã lưu', action: 'HospiterRes_CatalogueData',
          fields: [{ name: 'catalog', label: 'Danh mục (rybl21/zdinfo/dic_sfdl/dic_jx)', defaultValue: 'dic_sfdl' }],
          columns: [{ key: 'prm_ykc010', label: 'Mã' }] },
      ]} />
    </Shell>
  );
}
