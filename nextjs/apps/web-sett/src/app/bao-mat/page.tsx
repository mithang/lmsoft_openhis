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
      <p className="mt-1 text-sm text-slate-600">Nhật ký hệ thống thật, lọc IP thêm/xóa mềm thật qua Sett.API — chỉ thêm/xóa danh mục lọc IP, chưa có lớp trung gian đọc. Sao lưu cơ sở dữ liệu cần quyết vận hành, không giả lập.</p>
      <SettParityPanel sections={[
        // dot-1294 (W90): SysLogList select Id,Date,Account,... qua Q() ->
        // dictionary key nguyên văn r.GetName(i); Newtonsoft không camelCase
        // dictionary key nên cột Tài khoản đọc 'Account' (trước đọc
        // 'mã tài khoản' — không tồn tại trong JSON nên luôn trống).
        { title: 'Nhật ký hệ thống', action: 'SystemSecurity_GetLogList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tài khoản/mô-đun/loại)' }],
          columns: [{ key: 'Date', label: 'Thời gian' }, { key: 'Account', label: 'Tài khoản' }, { key: 'NickName', label: 'Tên' }, { key: 'Type', label: 'Loại' }, { key: 'ModuleName', label: 'Mô-đun' }, { key: 'Result', label: 'Kết quả' }, { key: 'Description', label: 'Mô tả' }] },
        { title: 'Lọc IP', action: 'FilterIP_GetGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa IP/mô tả'}],
          columns: [{ key: 'Id', label: 'Mã' }, { key: 'F_Type', label: 'Loại' }, { key: 'F_StartIP', label: 'IP từ' }, { key: 'F_EndIP', label: 'IP đến' }, { key: 'F_Description', label: 'Mô tả' }], rowAction: { label: 'Xóa dải IP', action: 'FilterIP_DeleteForm', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa mềm dải IP này?' } },
        // dot-452: grid trả dictionary key 'Id' nguyên văn; kết quả submit là
        // anonymous { Id } bị Newtonsoft camelCase thành 'id' — cột Mã phải đọc 'id'.
        { title: 'Thêm dải IP lọc', action: 'FilterIP_SubmitForm',
          fields: [{ name: 'F_StartIP', label: 'IP từ' , required: true}, { name: 'F_EndIP', label: 'IP đến' , required: true}, { name: 'F_Type', label: 'Loại chính sách', type: 'select', required: true, options: [
            { value: '', label: 'Vui lòng chọn' }, { value: 'true', label: 'Cho phép truy cập' }, { value: 'false', label: 'Từ chối truy cập' },
          ] }, { name: 'F_Description', label: 'Mô tả', type: 'textarea' , required: true}],
          columns: [{ key: 'id', label: 'Mã' }], submitLabel: 'Thêm dải IP', confirm: 'Thêm dải IP lọc? (chỉ CRUD danh mục)' },
        { title: 'Danh sách sao lưu cơ sở dữ liệu', action: 'DbBackup_GetGridJson', autoLoad: true,
          fields: [], columns: [{ key: 'F_DbName', label: 'Cơ sở dữ liệu' }, { key: 'F_FileName', label: 'Tệp' }, { key: 'F_FileSize', label: 'Kích thước' }, { key: 'F_BackupTime', label: 'Thời gian' }] },
        { title: 'Sao lưu cơ sở dữ liệu (cần quyết vận hành)', action: 'DbBackup_SubmitForm',
          fields: [{ name: 'F_DbName', label: 'Cơ sở dữ liệu' }], columns: [{ key: 'F_DbName', label: 'Cơ sở dữ liệu' }], submitLabel: 'Sao lưu' },
      ]} />
    </Shell>
  );
}
