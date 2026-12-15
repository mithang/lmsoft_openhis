import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { CommitView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/them-mrqc — Thêm vào kiểm soát chất lượng (dot-145).
 * Phần có API trong contract EMR.API: chọn bệnh nhân thật + gửi duyệt bệnh án
 * (CommitRecord) — bước EMR phía trước khi hồ sơ sang QC. Phần tạo hồ sơ/điểm
 * QC thuộc dịch vụ MRQC ngoài contract EMR.API (MrqcAdd/GetMrqcScore gốc gọi
 * sang hệ MRQC) nên vẫn BLOCKED-NO-API, ghi rõ thay vì giả vờ thêm được.
 */
export default async function MrqcAddPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-mrqc');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thêm vào kiểm soát chất lượng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chọn bệnh nhân thật và gửi duyệt bệnh án (CommitRecord) — phần EMR có API trong
        contract dot-145. Tạo hồ sơ QC và xem điểm QC thuộc dịch vụ MRQC ngoài, chưa có
        endpoint trong contract này.
      </p>
      <CommitView mode="commit" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Phần MRQC ngoài chưa kết nối"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />
    </Shell>
  );
}
