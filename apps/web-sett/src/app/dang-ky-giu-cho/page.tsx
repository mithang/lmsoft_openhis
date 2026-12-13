import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dang-ky-giu-cho — Đăng ký giữ chỗ chưa xác nhận.
 * Gốc .NET: DealGuiAnNotConfirmController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký giữ chỗ chưa xác nhận</h1>
      <p className="mt-1 text-sm text-slate-600">Xử lý đăng ký giữ chỗ chưa xác nhận (DealGuiAnNotConfirm).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — DealGuiAnNotConfirm (đăng ký giữ chỗ) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}, {"name": "ghsj", "label": "Giờ đăng ký (ghsj)", "type": "date"}]}
        submitLabel="Tra cứu giữ chỗ"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — DealGuiAnNotConfirm (đăng ký giữ chỗ) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
