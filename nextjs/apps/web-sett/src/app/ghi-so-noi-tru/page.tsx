import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-154 Sett parity phần 1 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ghi sổ nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Hồ sơ nội trú + tổng quyết toán thật; kế hoạch ghi sổ zy_jzjh theo số nội trú.</p>
      <SettParityPanel sections={[
        { title: 'Danh sách ghi sổ nội trú', action: 'BookkeepInHos_GetGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (zyh/kh/tên)' }],
          columns: [{ key: 'zyh', label: 'Số nội trú' }, { key: 'xm', label: 'Họ tên' }, { key: 'ks', label: 'Khoa' }, { key: 'bq', label: 'Khu' }, { key: 'cw', label: 'Giường' }, { key: 'zybz', label: 'Trạng thái' }, { key: 'settleCount', label: 'Số lần quyết toán' }, { key: 'totalSettled', label: 'Tổng đã quyết toán' }] },
        { title: 'Kế hoạch ghi sổ', action: 'BookkeepInHos_GetAccountingStatusDetail',
          fields: [{ name: 'zyh', label: 'Số nội trú (zyh)' }],
          columns: [{ key: 'jzjhId', label: 'Mã kế hoạch' }, { key: 'zyh', label: 'Số nội trú' }, { key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Ngày tạo' }] },
      ]} />
    </Shell>
  );
}
