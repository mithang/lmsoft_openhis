import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảo mật hệ thống — nhật ký</h1>
      <p className="mt-1 text-sm text-slate-600">SystemSecurity gốc: nhật ký hệ thống thật (Sys_Log). Sao lưu DB/lọc IP gốc chưa có dữ liệu/tích hợp — chưa làm, không giả lập.</p>
      <SettParityPanel sections={[
        { title: 'Nhật ký hệ thống', action: 'SystemSecurity_GetLogList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tài khoản/module/loại)' }],
          columns: [{ key: 'Date', label: 'Thời gian' }, { key: 'Account', label: 'Tài khoản' }, { key: 'NickName', label: 'Tên' }, { key: 'Type', label: 'Loại' }, { key: 'ModuleName', label: 'Module' }, { key: 'Result', label: 'Kết quả' }, { key: 'Description', label: 'Mô tả' }] },
      ]} />
    </Shell>
  );
}
