import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhap-vien — Nhập viện / Vào khu.
 * Gốc .NET: EntryRegistrationController (19 action: EntryAreaFrom, GetPatList, GetBedList, ChangeBed…)
 */
export default async function NhapVienPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhập viện / Vào khu</h1>
      <p className="mt-1 text-sm text-slate-600">Nhập viện (EntryArea, ChangeBed, GetBedList): xếp giường, chuyển khu, hủy nhập viện. Danh sách bệnh nhân chờ nhập viện (GetPatList) qua Sett.API nên phần đó chặn JWT.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — EntryRegistration (chỉ CIS Web 5234 đọc được); GetPatList qua Sett.API (cần token Sett.API)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu nhập viện"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — EntryRegistration (chỉ CIS Web 5234 đọc được); GetPatList qua Sett.API (cần token Sett.API)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
