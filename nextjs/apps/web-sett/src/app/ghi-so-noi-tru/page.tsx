import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ghi-so-noi-tru — Ghi sổ nội trú.
 * Gốc .NET: BookkeepInHosController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ghi sổ nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Ghi sổ phí điều trị nội trú theo kế hoạch (BookkeepInHos): khoản phí (sfxm), số tiền (jsh), ngày ghi sổ.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — BookkeepInHos (ghi sổ nội trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "xm", "label": "Họ tên (xm)", "type": "text"}, {"name": "sfxm", "label": "Khoản phí (sfxm)", "type": "text"}, {"name": "jsh", "label": "Số tiền (jsh)", "type": "text"}, {"name": "jzrq", "label": "Ngày ghi sổ (jzrq)", "type": "date"}]}
        submitLabel="Ghi sổ"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — BookkeepInHos (ghi sổ nội trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
