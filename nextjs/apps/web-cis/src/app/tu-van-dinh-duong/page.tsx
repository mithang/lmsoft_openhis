import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-van-dinh-duong — Tư vấn dinh dưỡng.
 * Gốc .NET: DietaryAdviceController — DoctorManage, chỉ kế thừa Index/Form
 */
export default async function TuVanDinhDuongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tư vấn dinh dưỡng</h1>
      <p className="mt-1 text-sm text-slate-600">Tư vấn dinh dưỡng cho bệnh nhân ngoại trú: thực đơn, chế độ ăn.</p>
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}]}
        submitLabel="Tra cứu"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — DietaryAdvice (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
          <CisWorkspace slug="tu-van-dinh-duong" />
    </Shell>
  );
}
