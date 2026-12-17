import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo hiểm thương mại</h1>
      <p className="mt-1 text-sm text-slate-600">CommercialInsurance/Filing gốc: danh mục bảo hiểm thương mại (xt_sybx) và hồ sơ đăng ký (xt_sbbab) — thêm/xóa mềm thật.</p>
      <SettParityPanel sections={[
        { title: 'Danh mục bảo hiểm thương mại', action: 'CommercialInsurance_GetListJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (mã/tên)'}],
          columns: [{ key: 'bxCode', label: 'Mã' }, { key: 'Name', label: 'Tên' }, { key: 'EnglishName', label: 'Tên tiếng Anh' }, { key: 'bxbl', label: 'Tỷ lệ' }], rowAction: { label: 'Xóa', action: 'CommercialInsurance_DeleteForm', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa bảo hiểm này?' } },
        { title: 'Thêm bảo hiểm thương mại', action: 'CommercialInsurance_SubmitForm',
          fields: [{ name: 'bxCode', label: 'Mã (bxCode)' , required: true}, { name: 'Name', label: 'Tên' , required: true}, { name: 'EnglishName', label: 'Tên tiếng Anh' , required: true}, { name: 'bxbl', label: 'Tỷ lệ (bxbl)', type: 'number', step: 'any' , required: true}],
          columns: [{ key: 'bxCode', label: 'Mã' }], submitLabel: 'Thêm', confirm: 'Thêm bảo hiểm thương mại?' },
        { title: 'Hồ sơ bảo hiểm thương mại', action: 'CommercialInsuranceFiling_SelectList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã BN/mã BH)'}],
          columns: [{ key: 'patId', label: 'Mã BN' }, { key: 'xm', label: 'Họ tên' }, { key: 'bxCode', label: 'Mã BH' }, { key: 'bxName', label: 'Tên BH' }, { key: 'ksrq', label: 'Từ ngày' }, { key: 'jsrq', label: 'Đến ngày' }], rowAction: { label: 'Xóa hồ sơ', action: 'CommercialInsuranceFiling_DeleteForm', paramKey: 'id', rowKey: 'id', confirm: 'Xóa hồ sơ này?' } },
        { title: 'Đăng ký hồ sơ', action: 'CommercialInsuranceFiling_SubmitForm',
          fields: [{ name: 'patId', label: 'Mã BN (patId)' , required: true}, { name: 'bxCode', label: 'Mã BH (bxCode)' , required: true}, { name: 'ksrq', label: 'Từ ngày', type: 'date' , required: true}, { name: 'jsrq', label: 'Đến ngày', type: 'date' , required: true}, { name: 'blh', label: 'Mã hồ sơ (blh)', required: true }, { name: 'zcs', label: 'Tổng lần (zcs)', type: 'number', required: true }, { name: 'sycs', label: 'Đã dùng (sycs)', type: 'number', required: true }],
          columns: [{ key: 'patId', label: 'Mã BN' }], submitLabel: 'Đăng ký', confirm: 'Đăng ký hồ sơ bảo hiểm?' },
      ]} />
    </Shell>
  );
}
