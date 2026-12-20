import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thu ngân ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán ngoại trú thật từ dữ liệu gốc; đơn thuốc chưa quyết toán theo số khám bệnh từ dữ liệu gốc. Thu phí đăng ký, thu tiền đơn chưa quyết toán và hủy thu thật ở các biểu mẫu dưới.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách quyết toán ngoại trú', action: 'OutpatCharge_GetpatientAccountList', autoLoad: true,
          fields: [{ name: 'kh', label: 'Từ khóa (tên/số bệnh án/mã quyết toán)' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt tự trả' }, { key: 'xjzffs', label: 'Phương thức' }, { key: 'fph', label: 'Số hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }, { key: 'CreateTime', label: 'Ngày quyết toán' }] },
        { title: 'Thông tin bệnh nhân theo số khám', action: 'OutpatCharge_GetSettPatientInfo',
          fields: [{ name: 'mzh', label: 'Số khám' }],
          columns: [{ key: 'registration', label: 'Đăng ký' }, { key: 'settlements', label: 'Quyết toán' }] },
        { title: 'Đơn thuốc chưa quyết toán', action: 'OutpatCharge_GetUnSettedPrescriptionBymzh',
          fields: [{ name: 'mzh', label: 'Số khám' }],
          columns: [{ key: 'cfnm', label: 'Mã đơn thuốc' }, { key: 'cfh', label: 'Số đơn' }, { key: 'cflxmc', label: 'Loại đơn' }, { key: 'ksmc', label: 'Khoa' }, { key: 'ysmc', label: 'Bác sĩ' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'cfzt', label: 'Trạng thái' }] },
        { title: 'Chi tiết quyết toán', action: 'OutpatCharge_GetOutpatientSettDetailGridJson',
          fields: [{ name: 'jsnm', label: 'jsnm quyết toán', type: 'number', step: '1' }],
          columns: [{ key: 'jsmxnm', label: 'Mã chi tiết quyết toán' }, { key: 'mxnm', label: 'Mã dòng chi tiết' }, { key: 'sl', label: 'Số lượng' }, { key: 'jyje', label: 'Số tiền' }, { key: 'CreateTime', label: 'Ngày tạo' }] },
        { title: 'Thu phí đăng ký khám', action: 'OutpatientReg_SaveChargeFee', submitLabel: 'Thu phí', confirm: 'Thu phí đăng ký này?',
          fields: [{ name: 'mzh', label: 'Số khám' , required: true}, { name: 'zfje', label: 'Số tiền (trống = phí đăng ký)', type: 'number', step: 'any' , required: true}],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'mzh', label: 'Số khám' }, { key: 'zje', label: 'Số tiền' }] },
        { title: 'Thu tiền đơn chưa quyết toán', action: 'OutpatCharge_SubmitForm', submitLabel: 'Thu tiền', confirm: 'Thu tiền các đơn chưa quyết toán của số khám này?',
          fields: [{ name: 'mzh', label: 'Số khám' , required: true}, { name: 'zfje', label: 'Thực thu', type: 'number', step: 'any', required: true }, { name: 'xjzffs', label: 'Phương thức thanh toán', required: true }, { name: 'fph', label: 'Số hóa đơn', required: true }],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'cfCount', label: 'Số đơn' }, { key: 'zje', label: 'Tổng tiền' }] },
        { title: 'Hủy thu (đảo ngược)', action: 'OutpatCharge_CancelCharge', submitLabel: 'Hủy thu', confirm: 'Hủy thu quyết toán này, khôi phục trạng thái trước thu?',
          fields: [{ name: 'jsnm', label: 'Mã quyết toán', type: 'number', step: '1' , required: true}],
          columns: [{ key: 'jsnm', label: 'Mã quyết toán' }, { key: 'cancelled', label: 'Đã hủy' }] },
      ]} />
    </Shell>
  );
}
