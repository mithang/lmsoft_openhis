import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { RegRecordSearch } from '@/components/RegRecordSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tai-khoan-benh-nhan — Tài khoản bệnh nhân.
 * Gốc .NET: AccountManageController (Index + nạp tiền / tra cứu số dư qua
 * DmnService đọc thẳng DB Sett — BLOCKED-NO-API cho đường ghi nạp tiền).
 * Hồ sơ đăng ký + phí đã thu ở đây là DỮ LIỆU THẬT qua Sett.API 7002
 * (OutpatRegRecord, không cần JWT — đã probe live với kh=10000).
 */
export default async function TaiKhoanBenhNhanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tài khoản bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">Hồ sơ đăng ký + phí khám/điều trị đã thu (thật, từ Sett.API); nạp tiền vào tài khoản chưa mở được vì cần Sett Web .NET.</p>
      <RegRecordSearch />
      <div className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Nạp tiền vào tài khoản</h2>
        <BlockedActionForm
          fields={[{"name": "kh", "label": "Số thẻ (kh)", "type": "text"}, {"name": "xm", "label": "Họ tên (xm)", "type": "text"}, {"name": "czje", "label": "Số tiền nạp (czje)", "type": "text"}, {"name": "zffs", "label": "Phương thức thanh toán (zffs)", "type": "text"}]}
          submitLabel="Nạp tiền"
          kind="BLOCKED-NO-API"
          endpoint="DB Sett nội bộ — AccountManage / xt_zh (chỉ Sett Web 5221 ghi được)"
          unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint nạp tiền vào Sett.API 7002."
          hint="Form nhập đúng tên field gốc .NET; số tiền nhập theo vi-VN (37,5 không thành 375). Submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
        />
      </div>
    </Shell>
  );
}
