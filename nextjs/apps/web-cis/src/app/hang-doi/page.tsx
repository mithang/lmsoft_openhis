import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hang-doi — Hàng đợi / Gọi số khám.
 * Gốc .NET: QueueInfoController (2 action: Index, CallNumber — CallNumber qua Sett.API SignInState)
 */
export default async function HangDoiPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hàng đợi / Gọi số khám</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách hàng đợi phòng khám là dữ liệu thật ở khu làm việc bên dưới. Chỉ nút gọi số còn chặn mã truy cập hệ thống viện phí riêng.</p>
      <BlockedActionForm
        fields={[{"name": "ks", "label": "Mã phòng khám", "type": "text"}, {"name": "xh", "label": "Số thứ tự gọi", "type": "text"}]}
        submitLabel="Gọi số"
        kind="BLOCKED-JWT"
        endpoint="Hệ thống viện phí gốc"
        unlock="Cần mã truy cập hệ thống viện phí (quyết F-API-01 tin cậy nội bộ đang chờ người dùng) và hệ thống viện phí đang chạy."
        hint="Chỉ gọi số còn chặn: biểu mẫu nhập đúng tên trường gốc, gửi chỉ hiển thị trạng thái chặn thật, không gọi số giả. Danh sách hàng đợi bên dưới là dữ liệu thật."
      />
      <CisWorkspace slug="hang-doi" />
    </Shell>
  );
}
