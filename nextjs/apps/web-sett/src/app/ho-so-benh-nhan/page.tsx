import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hồ sơ bệnh nhân — đăng ký/thẻ</h1>
      <p className="mt-1 text-sm text-slate-600">HospiterRes gốc: danh sách/hồ sơ bệnh nhân (xt_brjbxx), cập nhật tên/điện thoại, thẻ bệnh nhân (xt_card) cấp/hủy thật. Hồ sơ bệnh án SysPatientMedicalRecord gốc chưa có bảng tương ứng — chưa làm, không giả lập.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách bệnh nhân', action: 'HospiterRes_GetGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/blh/giấy tờ)' }],
          columns: [{ key: 'patid', label: 'Mã BN' }, { key: 'blh', label: 'Mã hồ sơ' }, { key: 'xm', label: 'Họ tên' }, { key: 'xb', label: 'Giới' }, { key: 'phone', label: 'Điện thoại' }] },
        { title: 'Cập nhật hồ sơ', action: 'HospiterRes_SubmitForm',
          fields: [{ name: 'patid', label: 'Mã BN (patid)' , required: true}, { name: 'xm', label: 'Họ tên' }, { name: 'phone', label: 'Điện thoại' }],
          columns: [{ key: 'patid', label: 'Mã BN' }, { key: 'updated', label: 'Đã cập nhật' }], submitLabel: 'Lưu hồ sơ', confirm: 'Cập nhật hồ sơ bệnh nhân?' },
        { title: 'Thẻ bệnh nhân', action: 'HospiterRes_GetCardNoInfo',
          fields: [{ name: 'keyword', label: 'Số thẻ/mã BN/tên'}],
          columns: [{ key: 'CardNo', label: 'Số thẻ' }, { key: 'CardTypeName', label: 'Loại thẻ' }, { key: 'hzxm', label: 'Họ tên' }, { key: 'patid', label: 'Mã BN' }], rowAction: { label: 'Hủy thẻ', action: 'HospiterRes_CardVoids', paramKey: 'CardNo', rowKey: 'CardNo', confirm: 'Hủy thẻ này?' } },
        { title: 'Cấp thẻ mới', action: 'HospiterRes_SubmitCard',
          fields: [{ name: 'patid', label: 'Mã BN (patid)' , required: true}, { name: 'CardNo', label: 'Số thẻ' , required: true}, { name: 'CardTypeName', label: 'Loại thẻ', defaultValue: 'The kham' , required: true}],
          columns: [{ key: 'CardNo', label: 'Số thẻ' }, { key: 'patid', label: 'Mã BN' }], submitLabel: 'Cấp thẻ', confirm: 'Cấp thẻ cho bệnh nhân?' },
        { title: 'Hồ sơ bệnh án lưu trữ (SysPatientMedicalRecord)', action: 'SysPatientMedicalRecord_GetTreeGridJson', autoLoad: true,
          fields: [{ name: 'blh', label: 'Mã hồ sơ (blh)'}],
          columns: [{ key: 'blh', label: 'Mã hồ sơ' }, { key: 'rq', label: 'Ngày' }, { key: 'bz', label: 'Ghi chú' }, { key: 'soDinhKem', label: 'Đính kèm' }], rowAction: { label: 'Xóa hồ sơ', action: 'SysPatientMedicalRecord_DeleteForm', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa mềm hồ sơ bệnh án này?' } },
        { title: 'Lưu metadata hồ sơ bệnh án', action: 'SysPatientMedicalRecord_SubmitForm',
          fields: [{ name: 'blh', label: 'Mã hồ sơ (blh)' , required: true}, { name: 'bz', label: 'Ghi chú', type: 'textarea' }, { name: 'attachName', label: 'Tên đính kèm' }, { name: 'attachPath', label: 'Đường dẫn đính kèm' , required: true}],
          columns: [{ key: 'blh', label: 'Mã hồ sơ' }], submitLabel: 'Lưu hồ sơ', confirm: 'Lưu metadata hồ sơ? (upload file chưa qua parity)' },
      ]} />
    </Shell>
  );
}
