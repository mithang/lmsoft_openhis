import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trung tâm bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">PatientCenter gốc: tìm bệnh nhân nội trú, phí nội trú (zy_xmjfb/zy_ypjfb), phí theo đại loại, tạm ứng, chẩn đoán nhập viện — dữ liệu thật Sett.</p>
      <SettParityPanel sections={[
        { title: 'Tìm bệnh nhân nội trú', action: 'PatientCenter_PatSearchInfo', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/zyh/blh/thẻ)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Mã hồ sơ' }, { key: 'ks', label: 'Khoa' }, { key: 'zybz', label: 'Trạng thái' }, { key: 'ryrq', label: 'Ngày nhập viện' }] },
        { title: 'Chi tiết phí nội trú', action: 'PatientCenter_GetFeeInfoGridList',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }, { name: 'sfdl', label: 'Đại loại phí (dl)' }],
          columns: [{ key: 'nguon', label: 'Nguồn' }, { key: 'sfxm', label: 'Hạng mục' }, { key: 'dl', label: 'Đại loại' }, { key: 'ksmc', label: 'Khoa' }, { key: 'sl', label: 'SL' }, { key: 'price', label: 'Đơn giá' }, { key: 'ssrq', label: 'Ngày' }] },
        { title: 'Phí theo đại loại', action: 'PatientCenter_GetFeeInfobySfdl',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'sfdl', label: 'Đại loại' }, { key: 'soDong', label: 'Số dòng' }, { key: 'tongSl', label: 'Tổng SL' }, { key: 'tongTien', label: 'Tổng tiền' }] },
        { title: 'Tạm ứng', action: 'PatientCenter_GetAdvancePayment',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zhCode', label: 'Tài khoản' }, { key: 'xm', label: 'Họ tên' }, { key: 'zhye', label: 'Số dư tạm ứng' }] },
        { title: 'Chẩn đoán nhập viện', action: 'PatientCenter_GetZdGridList',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'icd10', label: 'ICD10' }, { key: 'zdmc', label: 'Chẩn đoán' }] },
      ]} />
    </Shell>
  );
}
