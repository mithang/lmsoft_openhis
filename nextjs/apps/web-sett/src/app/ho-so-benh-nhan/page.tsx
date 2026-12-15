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
          fields: [{ name: 'patid', label: 'Mã BN (patid)' }, { name: 'xm', label: 'Họ tên' }, { name: 'phone', label: 'Điện thoại' }],
          columns: [{ key: 'patid', label: 'Mã BN' }, { key: 'updated', label: 'Đã cập nhật' }], submitLabel: 'Lưu hồ sơ', confirm: 'Cập nhật hồ sơ bệnh nhân?' },
        { title: 'Thẻ bệnh nhân', action: 'HospiterRes_GetCardNoInfo',
          fields: [{ name: 'keyword', label: 'Số thẻ/mã BN/tên' }],
          columns: [{ key: 'CardNo', label: 'Số thẻ' }, { key: 'CardTypeName', label: 'Loại thẻ' }, { key: 'hzxm', label: 'Họ tên' }, { key: 'patid', label: 'Mã BN' }], rowAction: { label: 'Hủy thẻ', action: 'HospiterRes_CardVoids', paramKey: 'CardNo', rowKey: 'CardNo', confirm: 'Hủy thẻ này?' } },
        { title: 'Cấp thẻ mới', action: 'HospiterRes_SubmitCard',
          fields: [{ name: 'patid', label: 'Mã BN (patid)' }, { name: 'CardNo', label: 'Số thẻ' }, { name: 'CardTypeName', label: 'Loại thẻ', defaultValue: 'The kham' }],
          columns: [{ key: 'CardNo', label: 'Số thẻ' }, { key: 'patid', label: 'Mã BN' }], submitLabel: 'Cấp thẻ', confirm: 'Cấp thẻ cho bệnh nhân?' },
      ]} />
    </Shell>
  );
}
