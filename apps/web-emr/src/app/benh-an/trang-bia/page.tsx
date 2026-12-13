import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/trang-bia — Trang bìa bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TrangBiaPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-homepage');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trang bìa bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trang bìa bệnh án (BASY): thông tin bệnh nhân, chẩn đoán, phẫu thuật, phí — trang tổng hợp của một lượt điều trị nội trú, theo pattern Epic chart review: một trang, sticky header bệnh nhân.
      </p>
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của MRHomePage (keyValue, zyh). Bấm “Tìm trang bìa” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[{ name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' }, { name: 'keyValue', label: 'Mã bệnh án (keyValue)', placeholder: 'Mã trang bìa bệnh án' }]}
        submitLabel='Tìm trang bìa'
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
