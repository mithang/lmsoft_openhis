import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chi-dinh-xet-nghiem — Chỉ định xét nghiệm / CĐHA.
 * Gốc .NET: ApplyController — DoctorManage (sqdh) + MedicalRecord LisSqdhQueryForm / PacsSqdhQueryForm
 */
export default async function ChiDinhXetNghiemPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉ định xét nghiệm / CĐHA</h1>
      <p className="mt-1 text-sm text-slate-600">Chỉ định xét nghiệm (sqdh), LIS (LisSqdhQueryForm, GetLisSqdhGridJson) và PACS (PacsSqdhQueryForm): đăng ký, tra cứu kết quả.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — Apply / LIS / PACS (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "sqdh", "label": "Số phiếu chỉ định (sqdh)", "type": "text"}, {"name": "jzId", "label": "Mã lượt khám (jzId)", "type": "text"}]}
        submitLabel="Tra cứu chỉ định"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — Apply / LIS / PACS (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
