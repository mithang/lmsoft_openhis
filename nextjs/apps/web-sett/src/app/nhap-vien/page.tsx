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
      <p className="mt-1 text-sm text-slate-600">Hồ sơ nội trú thật từ dữ liệu gốc; đăng ký nhập viện mới tạo hồ sơ mới đăng ký, hủy chỉ áp dụng hồ sơ mới chưa quyết toán.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách nội trú', action: 'Inpatient_GetInpatientListJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/zyh/blh/kh)'}, { name: 'zybz', label: 'Trạng thái nội trú'}],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'ks', label: 'Khoa' } /* dot-1378: bỏ cột Số thẻ (kh) — rowAction dùng zyh, payload strip kh */, { key: 'bq', label: 'Khu' }, { key: 'cw', label: 'Giường' }, { key: 'zybz', label: 'Trạng thái' }, { key: 'ryrq', label: 'Ngày vào viện' }, { key: 'cyrq', label: 'Ngày ra viện' }],
          rowAction: { label: 'Hủy nhập viện', action: 'Inpatient_CancelAdmission', paramKey: 'zyh', rowKey: 'zyh', confirm: 'Hủy hồ sơ nhập viện mới này? Chỉ hồ sơ mới nhập viện, chưa quyết toán mới hủy được.' } },
        { title: 'Đăng ký nhập viện mới', action: 'Inpatient_SaveAdmission', submitLabel: 'Nhập viện',
          confirm: 'Tạo hồ sơ đăng ký nhập viện mới?',
          fields: [{ name: 'patid', label: 'Mã bệnh nhân', type: 'number', step: '1' , required: true}, { name: 'ks', label: 'Khoa' , required: true}, { name: 'bq', label: 'Khu' , required: true}, { name: 'cw', label: 'Giường' , required: true}, { name: 'kh', label: 'Số thẻ' , required: true}, { name: 'ys', label: 'Bác sĩ' , required: true}],
          columns: [{ key: 'syxh', label: 'Mã bệnh án' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zybz', label: 'Trạng thái' }] },
      ]} />
    </Shell>
  );
}
