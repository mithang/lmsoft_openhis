import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quyết toán ra viện</h1>
      <p className="mt-1 text-sm text-slate-600">Hồ sơ và quyết toán nội trú thật zy_brjbxx/zy_js/zy_jsmx. Ghi quyết toán ra viện đầy đủ (BHYT/tiền) SaveSettle gốc tự trả lỗi BHYT stub — hiển thị đúng lỗi gốc, không giả lập.</p>
      <SettParityPanel sections={[
        { title: 'Thông tin hồ sơ nội trú', action: 'DischargeSettle_GetZybrInfo',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'xm', label: 'Họ tên' }, { key: 'blh', label: 'Số bệnh án' }, { key: 'ks', label: 'Khoa' }, { key: 'bq', label: 'Khu' }, { key: 'cw', label: 'Giường' }, { key: 'zybz', label: 'Trạng thái' }, { key: 'ryrq', label: 'Ngày vào viện' }, { key: 'cyrq', label: 'Ngày ra viện' }] },
        { title: 'Danh sách quyết toán nội trú', action: 'DischargeSettle_GetInpatientSettleStatusDetail',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'jsnm', label: 'jsnm' }, { key: 'zyts', label: 'Ngày nằm viện' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt tự trả' }, { key: 'fph', label: 'Số hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }, { key: 'jsksrq', label: 'Từ ngày' }, { key: 'jsjsrq', label: 'Đến ngày' }] },
        { title: 'Chi tiết quyết toán', action: 'DischargeSettle_GetDetailedQuery',
          fields: [{ name: 'jsnm', label: 'jsnm quyết toán', type: 'number' }],
          columns: [{ key: 'jsmxbh', label: 'jsmxbh' }, { key: 'xmjfbbh', label: 'Mã ghi phí' }, { key: 'yzlx', label: 'Loại y lệnh' }, { key: 'jyje', label: 'Số tiền' }, { key: 'CreateTime', label: 'Ngày tạo' }] },
        { title: 'Tổng hợp tiền quyết toán / tạm ứng', action: 'DischargeSettle_GetHospPreSettInfo',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'settleCount', label: 'Số lần quyết toán' }, { key: 'totalSettled', label: 'Tổng đã quyết toán' }, { key: 'totalSelfPay', label: 'Tổng tự trả' }, { key: 'depositBalance', label: 'Số dư tạm ứng' }] },
        { title: 'Lưu quyết toán ra viện (SaveSettle gốc)', action: 'DischargeSettle_SaveSettle', submitLabel: 'Lưu quyết toán', confirm: 'Gọi SaveSettle gốc?',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }] },
        { title: 'Hủy quyết toán ra viện (DoCancel)', action: 'DischargeSettle_DoCancel', submitLabel: 'Hủy quyết toán', confirm: 'Hủy quyết toán nội trú này?',
          fields: [{ name: 'expectedjsnm', label: 'jsnm quyết toán', type: 'number' , required: true}],
          columns: [{ key: 'cancelJsnm', label: 'jsnm hủy' }, { key: 'cxjsnm', label: 'jsnm gốc' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'zje', label: 'Số tiền' }] },
              // dot-158 phần 5: Settlement nội trú đọc + cập nhật số hóa đơn
        { title: 'Danh sách quyết toán nội trú (Settlement)', action: 'SettlementHosp_GetPaginationSettlementList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'zyh/jsnm/số HĐ' }],
          columns: [{ key: 'jsnm', label: 'QT' }, { key: 'zyh', label: 'Mã NV' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'jszt', label: 'Trạng thái' }] },
        { title: 'Cập nhật số hóa đơn quyết toán', action: 'SettlementHosp_UpdateSettInvoiceNo',
          fields: [{ name: 'jsnm', label: 'Mã QT (jsnm)', type: 'number' , required: true}, { name: 'fph', label: 'Số hóa đơn mới' , required: true}, { name: 'mzzybz', label: 'Loại quyết toán', type: 'select', required: true, options: [
            { value: '', label: 'Vui lòng chọn' }, { value: 'zy', label: 'Nội trú' }, { value: 'mz', label: 'Ngoại trú' },
          ] }],
          columns: [{ key: 'jsnm', label: 'QT' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'updated', label: 'Đã cập nhật' }],
          submitLabel: 'Cập nhật', confirm: 'Cập nhật số hóa đơn quyết toán?' },
      ]} />
    </Shell>
  );
}
