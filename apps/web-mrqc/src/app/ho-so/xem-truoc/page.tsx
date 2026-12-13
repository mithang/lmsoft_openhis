import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** /ho-so/xem-truoc — Xem trước hồ sơ (MedicalCenter/PreView + GetMedicalCenterBlTree). BLOCKED-JWT. */
export default async function PreviewPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xem trước hồ sơ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xem trước toàn văn hồ sơ bệnh án (cây văn bản theo loại mẫu) trước khi chấm điểm.
      </p>
      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa xem được hồ sơ"
        endpoint="Central api/MedicalBl/MedicalCenterBlwsTree (qua MRQC Web 5220, cần token AuthCenter)"
        unlock="Cần token AuthCenter (8015/8016 đang dừng) + quyết credential app nội bộ."
      />
    </Shell>
  );
}
