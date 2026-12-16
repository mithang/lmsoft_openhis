import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập viện / Bệnh nhân nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Hồ sơ nội trú thật từ zy_brjbxx; đăng ký nhập viện mới tạo hồ sơ zybz=0, hủy chỉ áp dụng hồ sơ mới chưa quyết toán.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách nội trú', action: 'Inpatient_GetInpatientListJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/zyh/blh/kh)'}, { name: 'zybz', label: 'Trạng thái zybz (0/1/3)'}],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'kh', label: 'Số thẻ' }, { key: 'ks', label: 'Khoa' }, { key: 'bq', label: 'Khu' }, { key: 'cw', label: 'Giường' }, { key: 'zybz', label: 'Trạng thái' }, { key: 'ryrq', label: 'Ngày vào viện' }, { key: 'cyrq', label: 'Ngày ra viện' }],
          rowAction: { label: 'Hủy nhập viện', action: 'Inpatient_CancelAdmission', paramKey: 'zyh', rowKey: 'zyh', confirm: 'Hủy hồ sơ nhập viện mới này? Chỉ hồ sơ zybz=0 chưa quyết toán mới hủy được.' } },
        { title: 'Đăng ký nhập viện mới', action: 'Inpatient_SaveAdmission', submitLabel: 'Nhập viện',
          confirm: 'Tạo hồ sơ đăng ký nhập viện mới?',
          fields: [{ name: 'patid', label: 'patid bệnh nhân', type: 'number' , required: true}, { name: 'ks', label: 'Khoa (ks)' , required: true}, { name: 'bq', label: 'Khu (bq)' , required: true}, { name: 'cw', label: 'Giường (cw)' , required: true}, { name: 'kh', label: 'Số thẻ (kh)' , required: true}, { name: 'ys', label: 'Bác sĩ (ys)' , required: true}],
          columns: [{ key: 'syxh', label: 'syxh' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zybz', label: 'Trạng thái' }] },
      ]} />
    </Shell>
  );
}
