import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-vung-bac-si — Từ vựng bác sĩ.
 * Gốc .NET: WordsController — chỉ kế thừa Index/Form từ OrgControllerBase
 */
export default async function TuVungBacSiPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ vựng bác sĩ</h1>
      <p className="mt-1 text-sm text-slate-600">Từ vựng / cụm từ dùng sẵn của bác sĩ khi ghi bệnh án — hệ thống gốc chưa từng có dữ liệu cho mục này.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Hệ gốc không có dữ liệu từ vựng bác sĩ"
        endpoint="Gốc rỗng — chỉ kế thừa từ dữ liệu gốc, không thao tác, không dịch vụ nghiệp vụ, không bảng từ vựng."
        unlock="Không phải chờ kết nối dữ liệu: muốn có tính năng này phải xây mới (bảng dữ liệu + nghiệp vụ + giao diện) theo quyết nghiệp vụ riêng; cổng không bịa cụm từ mẫu."
      />
    </Shell>
  );
}
