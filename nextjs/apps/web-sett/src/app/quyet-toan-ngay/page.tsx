import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quyết toán ngày</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán ngày ngoại trú/nội trú thật (gốc nghiệp vụ chưa triển khai — ghi theo bảng gốc, hủy được).</p>
      <SettParityPanel sections={[
        { title: 'Danh sách quyết toán ngày', action: 'DaySettle_GetDaySettListJson', autoLoad: true,
          fields: [{ name: 'mzzybz', label: 'Loại quyết toán', type: 'select', options: [
            { value: '', label: 'Tất cả' }, { value: '0', label: 'Ngoại trú' }, { value: '1', label: 'Nội trú' },
          ] }],
          columns: [{ key: 'Id', label: 'Mã' }, { key: 'mzzybz', label: 'Loại' }, { key: 'bcje', label: 'Số tiền lần này' }, { key: 'LastJsTime', label: 'Thời điểm quyết toán' }, { key: 'CreatorCode', label: 'Người tạo' }] },
        { title: 'Lần quyết toán gần nhất', action: 'DaySettle_GetLastDaySettTime',
          fields: [{ name: 'mzzybz', label: 'Loại quyết toán', type: 'select', defaultValue: '0', options: [
            { value: '0', label: 'Ngoại trú' }, { value: '1', label: 'Nội trú' },
          ] }],
          columns: [{ key: 'mzzybz', label: 'Loại' }, { key: 'bcje', label: 'Số tiền' }, { key: 'LastJsTime', label: 'Thời điểm' }] },
        // dot-458: DaySettSave/DaySettCancel trả anonymous { Id = ... } -> AddNewtonsoftJson
        // camelCase thành 'id' (khác list dictionary giữ 'Id' ở section đầu) nên cột Mã submit đọc 'id'.
        { title: 'Quyết toán ngày ngoại trú', action: 'DaySettle_SaveOutpatientDaySettle', submitLabel: 'Quyết toán ngoại trú', confirm: 'Chốt quyết toán ngày ngoại trú tới hiện tại?',
          columns: [{ key: 'id', label: 'Mã' }, { key: 'bcje', label: 'Số tiền' }, { key: 'jsCount', label: 'Số quyết toán' }] },
        { title: 'Quyết toán ngày nội trú', action: 'DaySettle_SaveInpatientDaySettle', submitLabel: 'Quyết toán nội trú', confirm: 'Chốt quyết toán ngày nội trú tới hiện tại?',
          columns: [{ key: 'id', label: 'Mã' }, { key: 'bcje', label: 'Số tiền' }, { key: 'jsCount', label: 'Số quyết toán' }] },
        { title: 'Hủy quyết toán ngày', action: 'DaySettle_CancleDaySettleInfo', submitLabel: 'Hủy', confirm: 'Hủy quyết toán ngày này?',
          fields: [{ name: 'Id', label: 'Mã quyết toán ngày' , required: true}],
          columns: [{ key: 'id', label: 'Mã' }, { key: 'cancelled', label: 'Đã hủy' }] },
      ]} />
    </Shell>
  );
}
