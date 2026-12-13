import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dang-ky-kham — Đăng ký khám.
 * Gốc .NET: BespeakRegisterController (Index + đặt lịch hẹn; MzBespeakRegisterController ở CIS.API 5334)
 */
export default async function DangKyKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký khám</h1>
      <p className="mt-1 text-sm text-slate-600">Đặt lịch hẹn khám ngoại trú: bệnh nhân đăng ký khám theo khoa, ngày hẹn và bác sĩ. Luồng Epic Ambulatory / Athenahealth: đăng ký → khám → chỉ định → thuốc → viện phí → ra viện.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — BespeakRegister / đặt lịch hẹn khám (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}, {"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "yyrq", "label": "Ngày hẹn (yyrq)", "type": "date"}, {"name": "ks", "label": "Khoa khám (ks)", "type": "text"}]}
        submitLabel="Tìm lịch hẹn"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — BespeakRegister / đặt lịch hẹn khám (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
