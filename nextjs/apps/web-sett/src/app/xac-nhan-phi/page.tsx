import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xác nhận phí</h1>
      <p className="mt-1 text-sm text-slate-600">FeeConfirm gốc chỉ có View gọi URL placeholder (stub vendor) — trang này đọc phí nội trú thật (zy_xmjfb/zy_ypjfb) để đối chiếu/xác nhận bằng mắt; ghi xác nhận gốc không tồn tại nên không giả lập nút ghi.</p>
      <SettParityPanel sections={[
        { title: 'Phí nội trú cần xác nhận', action: 'FeeConfirm_GetFeeList', autoLoad: true,
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }, { name: 'sfdl', label: 'Đại loại phí (dl)' }],
          columns: [{ key: 'nguon', label: 'Nguồn' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'sfxm', label: 'Hạng mục' }, { key: 'dl', label: 'Đại loại' }, { key: 'ksmc', label: 'Khoa' }, { key: 'sl', label: 'SL' }, { key: 'price', label: 'Đơn giá' }, { key: 'ssrq', label: 'Ngày' }] },
      ]} />
    </Shell>
  );
}
