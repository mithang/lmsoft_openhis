import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dữ liệu BHYT (DataMedicalInsurance) — dot-147: giữ blocked có lý do thật.
 * Controller gốc chỉ có Index() trả view, không có action dữ liệu nào để
 * BaseController bọc; view gốc tự gọi gì chưa kiểm chứng được nên không bịa
 * bảng/form. Danh mục BHYT đọc được ở trang Cơ sở dữ liệu BHYT (GzybBaseInfo).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dữ liệu BHYT</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trang xem dữ liệu bảo hiểm y tế (DataMedicalInsurance) của bản .NET gốc.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa có dữ liệu để hiển thị"
        endpoint="DataMedicalInsurance/Index (controller gốc chỉ có view, không action dữ liệu)"
        unlock="Cần kiểm chứng view gốc tự gọi nguồn dữ liệu nào rồi mới thêm endpoint tương ứng; portal mới không bịa bảng dữ liệu BHYT."
      />
    </Shell>
  );
}
